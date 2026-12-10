/**
 * Révision espacée : algorithme SM-2 (SuperMemo 2, P. Woźniak, 1987).
 *
 * - qualité q de 0 à 5 ; q < 3 = oubli : les répétitions repartent de zéro ;
 * - facilité EF' = EF + (0,1 − (5 − q) × (0,08 + (5 − q) × 0,02)), jamais sous 1,3 ;
 * - intervalles : 1 jour, puis 6 jours, puis intervalle précédent × EF (arrondi).
 *
 * Les échéances sont posées au début du jour (minuit local) : une carte « pour demain »
 * est disponible dès le matin, quelle que soit l'heure de la révision précédente.
 */
import type { CarteRevision } from '@/schemas/sauvegarde'

export type Qualite = 0 | 1 | 2 | 3 | 4 | 5

export const FACILITE_INITIALE = 2.5
export const FACILITE_MIN = 1.3
const JOUR = 86_400_000

/** Les quatre boutons de la révision, du plus difficile au plus facile. */
export const REPONSES_SRS = [
  { qualite: 1, libelle: 'À revoir', touche: '1' },
  { qualite: 3, libelle: 'Difficile', touche: '2' },
  { qualite: 4, libelle: 'Bien', touche: '3' },
  { qualite: 5, libelle: 'Facile', touche: '4' },
] as const satisfies readonly { qualite: Qualite; libelle: string; touche: string }[]

export function debutDuJour(t: number): number {
  const d = new Date(t)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

export function finDuJour(t: number): number {
  const d = new Date(t)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - 1
}

/** Ajoute n jours calendaires (robuste aux changements d'heure). */
export function ajouterJours(t: number, n: number): number {
  const d = new Date(t)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime()
}

export function nouvelleFacilite(ef: number, q: Qualite): number {
  const e = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  return Math.max(FACILITE_MIN, Math.round(e * 1000) / 1000)
}

/** Applique une réponse à une carte (nouvelle carte si `carte` est absente). */
export function noter(
  carte: CarteRevision | undefined,
  init: Pick<CarteRevision, 'id' | 'type'>,
  q: Qualite,
  maintenant: number,
): CarteRevision {
  const ef = carte?.facilite ?? FACILITE_INITIALE
  const reps = carte?.repetitions ?? 0
  const precedent = carte?.intervalleJours ?? 0
  const facilite = nouvelleFacilite(ef, q)

  let repetitions: number
  let intervalleJours: number
  if (q < 3) {
    repetitions = 0
    intervalleJours = 1
  } else {
    repetitions = reps + 1
    intervalleJours =
      repetitions === 1 ? 1 : repetitions === 2 ? 6 : Math.max(1, Math.round(precedent * ef))
  }

  return {
    id: init.id,
    type: init.type,
    facilite,
    intervalleJours,
    repetitions,
    echeance: ajouterJours(debutDuJour(maintenant), intervalleJours),
    derniere: maintenant,
  }
}

/** Une carte est à réviser si son échéance tombe aujourd'hui ou avant. */
export function estDue(carte: Pick<CarteRevision, 'echeance'>, maintenant: number): boolean {
  return carte.echeance <= finDuJour(maintenant)
}

export function cartesDues<C extends Pick<CarteRevision, 'echeance'>>(
  cartes: readonly C[],
  maintenant: number,
): C[] {
  return cartes.filter((c) => estDue(c, maintenant)).sort((a, b) => a.echeance - b.echeance)
}

export const TAILLE_SESSION = { min: 10, max: 20, defaut: 15 } as const

/**
 * Compose une session courte : d'abord les cartes dues (les plus en retard d'abord),
 * puis des nouvelles cartes pour compléter, sans dépasser `taille`.
 */
export function composerSession<T>(
  dues: readonly T[],
  nouvelles: readonly T[],
  taille: number,
): T[] {
  const n = Math.max(1, Math.round(taille))
  return [...dues.slice(0, n), ...nouvelles.slice(0, Math.max(0, n - dues.length))]
}

/** Prochaine échéance (pour afficher « prochaine révision dans … »). */
export function prochaineEcheance(
  cartes: readonly Pick<CarteRevision, 'echeance'>[],
): number | null {
  if (!cartes.length) return null
  return Math.min(...cartes.map((c) => c.echeance))
}

/** Nombre de jours (arrondi) entre maintenant et une échéance future. */
export function joursAvantEcheance(echeance: number, maintenant: number): number {
  return Math.max(0, Math.round((debutDuJour(echeance) - debutDuJour(maintenant)) / JOUR))
}
