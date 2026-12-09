import { z } from 'zod'
import { dateIsoSchema } from './common'

export const CATEGORIES_REGLEMENTAIRES = [
  'tarifs',
  'remboursement',
  'reste-a-charge',
  'hospitalisation',
  'acces-dossier',
  'conservation',
  'identitovigilance',
  'teletransmission',
  'autre',
] as const

export const UNITES = ['EUR', 'pourcentage', 'jours', 'heures', 'mois', 'ans', 'nombre'] as const

/**
 * Une valeur réglementaire (montant, taux, délai, seuil, durée).
 * Règle d'or : aucun chiffre n'est écrit en dur dans le contenu ; on référence l'id ici
 * (« {{reg:participation-forfaitaire.montant}} » dans un texte, « reg:… » dans une formule).
 */
export const valeurReglementaireSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)*$/),
  categorie: z.enum(CATEGORIES_REGLEMENTAIRES),
  libelle: z.string().min(3),
  valeur: z.number(),
  unite: z.enum(UNITES),
  applicableDepuis: dateIsoSchema.optional(),
  source: z.object({ libelle: z.string().min(3), url: z.url({ protocol: /^https$/ }) }),
  /** Date de la dernière vérification sur la source. */
  verifieLe: dateIsoSchema,
  /** Valeur non confirmée sur une source officielle : badge « à vérifier » dans l'app. */
  aVerifier: z.boolean(),
  note: z.string().optional(),
  /** Valeurs précédentes, pour comprendre un relevé ancien. */
  historique: z
    .array(z.object({ valeur: z.number(), jusquAu: dateIsoSchema, note: z.string().optional() }))
    .optional(),
})
export type ValeurReglementaire = z.infer<typeof valeurReglementaireSchema>

export const reglementaireSchema = z
  .object({
    meta: z.object({ description: z.string(), miseAJour: dateIsoSchema }),
    valeurs: z.array(valeurReglementaireSchema),
  })
  .superRefine((r, ctx) => {
    const vus = new Set<string>()
    for (const v of r.valeurs) {
      if (vus.has(v.id))
        ctx.addIssue({ code: 'custom', message: `Valeur réglementaire en double : ${v.id}` })
      vus.add(v.id)
      if (v.unite === 'pourcentage' && (v.valeur < 0 || v.valeur > 100)) {
        ctx.addIssue({
          code: 'custom',
          message: `${v.id} : un pourcentage doit être entre 0 et 100`,
        })
      }
    }
  })
export type Reglementaire = z.infer<typeof reglementaireSchema>
