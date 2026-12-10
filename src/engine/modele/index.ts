import { formater } from '@/engine/reglementaire'
import type { ValeurReglementaire } from '@/schemas/reglementaire'

/** « {{reg:id}} » ou « {{var:nom}} » dans un texte de contenu. */
export const MOTIF_MODELE = /\{\{(reg|var):([a-zA-Z0-9.-]+)\}\}/g

const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })

/**
 * Remplace les valeurs réglementaires et les variables du cas dans un texte.
 * Une référence inconnue est laissée telle quelle (la validation du build l'aura signalée).
 */
export function resoudreModele(
  texte: string,
  reg: ReadonlyMap<string, ValeurReglementaire>,
  variables: Readonly<Record<string, number>> = {},
): string {
  return texte.replace(MOTIF_MODELE, (brut, type: string, id: string) => {
    if (type === 'reg') {
      const v = reg.get(id)
      return v ? formater(v) : brut
    }
    const v = variables[id]
    return v === undefined ? brut : nf.format(v)
  })
}

/** Variables citées par « {{var:…}} » dans un texte. */
export function variablesCitees(texte: string): string[] {
  return [...texte.matchAll(MOTIF_MODELE)].filter((m) => m[1] === 'var').map((m) => m[2] as string)
}

/**
 * Montant ou pourcentage écrit en dur (« 2 € », « 70 % », « 25,50 euros »).
 * Interdit dans le contenu : il faut citer {{reg:…}} (valeur réglementaire) ou {{var:…}} (donnée du cas).
 */
export const MOTIF_CHIFFRE_EN_DUR =
  /\d[\d\u00a0\u202f ]*(?:[.,]\d+)?\s?(?:€|euros?\b|%|pour ?cent\b)/i
