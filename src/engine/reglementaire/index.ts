import type { Reglementaire, ValeurReglementaire } from '@/schemas/reglementaire'

/** « {{reg:participation-forfaitaire.montant}} » dans un texte. */
export const MOTIF_REG_TEXTE = /\{\{reg:([a-z0-9.-]+)\}\}/g
/** « reg:participation-forfaitaire.montant » dans une formule de calcul. */
export const MOTIF_REG_FORMULE = /reg:([a-z0-9-]+(?:\.[a-z0-9-]+)*)/g

export function indexer(reg: Reglementaire): Map<string, ValeurReglementaire> {
  return new Map(reg.valeurs.map((v) => [v.id, v]))
}

/** Espace insécable entre le nombre et l'unité (typographie française). */
const ESP = '\u00a0'

const nf = (min: number, max: number) =>
  new Intl.NumberFormat('fr-FR', { minimumFractionDigits: min, maximumFractionDigits: max })

/** Formate une valeur réglementaire en français (« 2 € », « 70 % », « 48 heures »…). */
export function formater(v: Pick<ValeurReglementaire, 'valeur' | 'unite'>): string {
  const entier = Number.isInteger(v.valeur)
  const n = nf(entier ? 0 : 2, 2).format(v.valeur)
  switch (v.unite) {
    case 'EUR':
      return `${n}${ESP}€`
    case 'pourcentage':
      return `${nf(0, 2).format(v.valeur)}${ESP}%`
    case 'jours':
      return `${n}${ESP}jour${v.valeur > 1 ? 's' : ''}`
    case 'heures':
      return `${n}${ESP}heure${v.valeur > 1 ? 's' : ''}`
    case 'mois':
      return `${n}${ESP}mois`
    case 'ans':
      return `${n}${ESP}an${v.valeur > 1 ? 's' : ''}`
    case 'nombre':
      return n
  }
}

/** Remplace les références {{reg:…}} d'un texte par leur valeur formatée. */
export function resoudreTexte(texte: string, index: Map<string, ValeurReglementaire>): string {
  return texte.replace(MOTIF_REG_TEXTE, (brut, id: string) => {
    const v = index.get(id)
    return v ? formater(v) : brut
  })
}

/** Liste les identifiants réglementaires cités dans un texte ou une formule. */
export function referencesCitees(texte: string): string[] {
  const ids = new Set<string>()
  for (const m of texte.matchAll(MOTIF_REG_TEXTE)) if (m[1]) ids.add(m[1])
  for (const m of texte.matchAll(MOTIF_REG_FORMULE)) if (m[1]) ids.add(m[1])
  return [...ids]
}
