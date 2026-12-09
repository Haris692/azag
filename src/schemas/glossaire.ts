import { z } from 'zod'
import { baseContenuSchema, idSchema } from './common'

export const CATEGORIES_GLOSSAIRE = {
  terminologie: 'Terminologie médicale (préfixes, suffixes, racines)',
  anatomie: 'Anatomie de base',
  pathologies: 'Pathologies courantes',
  examens: 'Examens',
  'actes-traitements': 'Actes et traitements',
  specialites: 'Spécialités et professionnels de santé',
  sigles: 'Sigles et abréviations',
  medicaments: 'Classes de médicaments',
  'droit-ethique': 'Droit et éthique',
  identitovigilance: 'Identitovigilance et INS',
  'securite-sociale': 'Sécurité sociale et financement',
  teletransmission: 'Télétransmission',
  organisation: 'Organisation du système de santé',
  hopital: 'Hôpital',
  numerique: 'Numérique en santé',
  'qualite-vigilances': 'Qualité et vigilances',
  handicap: 'Handicap et accessibilité',
  'eco-responsabilite': 'Éco-responsabilité',
  bureautique: 'Bureautique et sécurité numérique',
  english: 'English at the front desk',
} as const
export type CategorieGlossaire = keyof typeof CATEGORIES_GLOSSAIRE
const categories = Object.keys(CATEGORIES_GLOSSAIRE) as [
  CategorieGlossaire,
  ...CategorieGlossaire[],
]

export const termeSchema = baseContenuSchema.extend({
  terme: z.string().min(1),
  categorie: z.enum(categories),
  definitionSimple: z.string().min(10),
  definitionExamen: z.string().min(10),
  /** Ex. gastr/o/scop/ie */
  decomposition: z
    .array(
      z.object({
        morceau: z.string(),
        sens: z.string(),
        nature: z.enum(['prefixe', 'racine', 'suffixe', 'voyelle-de-liaison']),
      }),
    )
    .default([]),
  exemple: z.string().min(10),
  abreviation: z.string().optional(),
  anglais: z.object({ terme: z.string(), exemple: z.string().optional() }).optional(),
  synonymes: z.array(z.string()).default([]),
  pieges: z.array(z.string()).default([]),
  /** Identifiants d'autres termes du glossaire. */
  lies: z.array(idSchema).default([]),
})
export type Terme = z.infer<typeof termeSchema>
export const glossaireFichierSchema = z.array(termeSchema)
