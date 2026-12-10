/**
 * Prise en charge financière d'un acte (cœur du moteur, phase 1).
 *
 * Toutes les valeurs (taux, participation forfaitaire, forfait journalier…) viennent de
 * reglementaire.json par leur identifiant : aucun chiffre réglementaire n'est écrit ici.
 * Le moteur rend aussi les étapes du calcul, pour la correction détaillée.
 *
 * Périmètre actuel : consultation ou acte médical en ville (parcours de soins, hors parcours,
 * ALD, Alsace-Moselle), participation forfaitaire et ses exonérations, dépassement
 * d'honoraires, complémentaire (contrat responsable), forfait journalier hospitalier.
 * Les autres situations (maternité, AT-MP, franchises, actes lourds…) arrivent en phase 3.
 */

export interface ValeurReg {
  valeur: number
  unite: string
}
export type IndexReg = ReadonlyMap<string, ValeurReg>

export const REG = {
  tauxParcours: 'remboursement.taux-amo-consultation',
  tauxHorsParcours: 'remboursement.taux-amo-hors-parcours',
  tauxAld: 'remboursement.taux-amo-ald',
  tauxAlsaceMoselle: 'remboursement.taux-amo-alsace-moselle-consultation',
  participationForfaitaire: 'reste-a-charge.participation-forfaitaire.montant',
  forfaitJournalier: 'hospitalisation.forfait-journalier',
} as const

export class ErreurFinance extends Error {}

function lire(reg: IndexReg, id: string): number {
  const v = reg.get(id)
  if (!v) throw new ErreurFinance(`Valeur réglementaire inconnue : ${id}`)
  return v.valeur
}

/** Arrondi au centime (évite 20.999999). */
export function centimes(x: number): number {
  return Math.round((x + Number.EPSILON) * 100) / 100
}

export interface Acte {
  /** Montant facturé par le praticien. */
  tarifPratique: number
  /** Base de remboursement de la Sécurité sociale. */
  baseRemboursement: number
  /** La participation forfaitaire s'applique (consultation, acte médical, radiologie, biologie). */
  soumisParticipation?: boolean
}

export interface Situation {
  /** Consultation dans le parcours de soins coordonnés (par défaut : oui). */
  parcoursDeSoins?: boolean
  /** Acte en rapport avec l'affection de longue durée du patient. */
  aldEnRapport?: boolean
  /** Assuré du régime local d'Alsace-Moselle. */
  alsaceMoselle?: boolean
  /** Exonérations de la participation forfaitaire (voir la note de reglementaire.json). */
  mineur?: boolean
  grossesseExoneree?: boolean
  c2s?: boolean
  ame?: boolean
  /**
   * Complémentaire santé (contrat responsable). `plafondPourcentBR` = remboursement total
   * (Sécurité sociale + complémentaire) en % de la base, ex. 200 ; absent = ticket modérateur seul.
   */
  complementaire?: { plafondPourcentBR?: number } | null
}

export interface Etape {
  libelle: string
  montant: number
  /** Détail lisible (« 30,00 € × 70 % »). */
  detail?: string
}

export interface PriseEnCharge {
  base: number
  tarif: number
  tauxAmo: number
  partAmoBrute: number
  participationForfaitaire: number
  partAmo: number
  ticketModerateur: number
  /** Part du ticket modérateur due au non-respect du parcours (non prise en charge par un contrat responsable). */
  majorationHorsParcours: number
  depassement: number
  partComplementaire: number
  resteACharge: number
  exonerations: string[]
  etapes: Etape[]
}

const eur = (x: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(x)

/** Taux AMO applicable (en %) et sa justification. */
export function tauxAmo(reg: IndexReg, s: Situation): { taux: number; motif: string } {
  if (s.aldEnRapport) return { taux: lire(reg, REG.tauxAld), motif: 'acte en rapport avec l’ALD' }
  if (s.parcoursDeSoins === false)
    return { taux: lire(reg, REG.tauxHorsParcours), motif: 'hors parcours de soins coordonnés' }
  if (s.alsaceMoselle)
    return { taux: lire(reg, REG.tauxAlsaceMoselle), motif: 'régime local d’Alsace-Moselle' }
  return { taux: lire(reg, REG.tauxParcours), motif: 'dans le parcours de soins coordonnés' }
}

export function exonerationsParticipation(s: Situation): string[] {
  const out: string[] = []
  if (s.mineur) out.push('patient mineur')
  if (s.grossesseExoneree) out.push('grossesse (à partir du 6e mois)')
  if (s.c2s) out.push('bénéficiaire de la C2S')
  if (s.ame) out.push('bénéficiaire de l’AME')
  return out
}

export function calculerPriseEnCharge(reg: IndexReg, acte: Acte, s: Situation = {}): PriseEnCharge {
  const base = acte.baseRemboursement
  const tarif = acte.tarifPratique
  if (base < 0 || tarif < 0) throw new ErreurFinance('Montants négatifs')
  const etapes: Etape[] = []

  const { taux, motif } = tauxAmo(reg, s)
  const partAmoBrute = centimes((base * taux) / 100)
  etapes.push({
    libelle: `Part Assurance maladie (${motif})`,
    montant: partAmoBrute,
    detail: `${eur(base)} × ${taux} %`,
  })

  const exonerations = exonerationsParticipation(s)
  const soumis = acte.soumisParticipation !== false
  const participationForfaitaire =
    soumis && !exonerations.length
      ? Math.min(lire(reg, REG.participationForfaitaire), partAmoBrute)
      : 0
  if (participationForfaitaire > 0) {
    etapes.push({
      libelle: 'Participation forfaitaire déduite du remboursement',
      montant: -participationForfaitaire,
    })
  } else if (soumis) {
    etapes.push({
      libelle: `Pas de participation forfaitaire (${exonerations.join(', ')})`,
      montant: 0,
    })
  }
  const partAmo = centimes(partAmoBrute - participationForfaitaire)

  const ticketModerateur = centimes(base - partAmoBrute)
  const tauxParcours = lire(reg, REG.tauxParcours)
  const majorationHorsParcours =
    s.parcoursDeSoins === false && !s.aldEnRapport
      ? centimes(Math.max(0, (base * (tauxParcours - taux)) / 100))
      : 0
  etapes.push({
    libelle: 'Ticket modérateur',
    montant: ticketModerateur,
    detail: `${eur(base)} − ${eur(partAmoBrute)}`,
  })

  const depassement = centimes(Math.max(0, tarif - base))
  if (depassement > 0)
    etapes.push({
      libelle: 'Dépassement d’honoraires',
      montant: depassement,
      detail: `${eur(tarif)} − ${eur(base)}`,
    })

  let partComplementaire = 0
  if (s.complementaire) {
    const tmCouvert = centimes(ticketModerateur - majorationHorsParcours)
    const plafond = s.complementaire.plafondPourcentBR
    const depassementCouvert =
      plafond !== undefined ? Math.min(depassement, Math.max(0, (base * plafond) / 100 - base)) : 0
    partComplementaire = centimes(tmCouvert + depassementCouvert)
    etapes.push({
      libelle: 'Part complémentaire',
      montant: partComplementaire,
      detail:
        majorationHorsParcours > 0
          ? 'ticket modérateur hors majoration du parcours (contrat responsable)'
          : depassementCouvert > 0
            ? `ticket modérateur + dépassement dans la limite de ${plafond} % de la base`
            : 'ticket modérateur',
    })
  }

  const resteACharge = centimes(tarif - partAmo - partComplementaire)
  etapes.push({ libelle: 'Reste à charge du patient', montant: resteACharge })

  return {
    base,
    tarif,
    tauxAmo: taux,
    partAmoBrute,
    participationForfaitaire,
    partAmo,
    ticketModerateur,
    majorationHorsParcours,
    depassement,
    partComplementaire,
    resteACharge,
    exonerations,
    etapes,
  }
}

/** Forfait journalier hospitalier : dû pour chaque jour, jour de sortie compris. */
export function forfaitJournalier(reg: IndexReg, jours: number, exonere = false): number {
  if (exonere || jours <= 0) return 0
  return centimes(lire(reg, REG.forfaitJournalier) * Math.ceil(jours))
}

/** Rendu de monnaie (null si la somme donnée est insuffisante). */
export function renduMonnaie(du: number, donne: number): number | null {
  const r = centimes(donne - du)
  return r < 0 ? null : r
}
