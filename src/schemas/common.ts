import { z } from 'zod'

/** Compétences du REAC TP-00057 v09 : 7 compétences professionnelles + 3 transversales. */
export const COMPETENCES_PRO = ['CP1', 'CP2', 'CP3', 'CP4', 'CP5', 'CP6', 'CP7'] as const
export const COMPETENCES_TRANSVERSALES = ['CT1', 'CT2', 'CT3'] as const
export const COMPETENCES = [...COMPETENCES_PRO, ...COMPETENCES_TRANSVERSALES] as const

export const competenceIdSchema = z.enum(COMPETENCES)
export type CompetenceId = z.infer<typeof competenceIdSchema>

/** Identifiant d'un élément du référentiel : critère, savoir-faire ou savoir. Ex. « CP1.CR2 », « CP3.SAV7 ». */
export const REF_ELEMENT_REGEX = /^(CP[1-7]|CT[1-3])\.(CR|SFT|SFO|SFR|SAV)\d+$/
export const refElementIdSchema = z
  .string()
  .regex(REF_ELEMENT_REGEX, 'Identifiant de référentiel invalide')
export const critereIdSchema = z
  .string()
  .regex(/^(CP[1-7]|CT[1-3])\.CR\d+$/, 'Identifiant de critère invalide')

/**
 * Ce qu'un élément de contenu couvre dans le référentiel :
 * - un identifiant exact (« CP1.SFT9 ») ;
 * - ou une notion partagée « cle:<clé> » (ex. « cle:appliquer-les-regles-d-identitovigilance »),
 *   qui couvre cette notion dans chacune des compétences listées par l'élément.
 */
export const couvreSchema = z.array(
  z
    .string()
    .regex(
      /^((CP[1-7]|CT[1-3])\.(CR|SFT|SFO|SFR|SAV)\d+|cle:[a-z0-9-]+)$/,
      'Entrée « couvre » invalide',
    ),
)

export const idSchema = z
  .string()
  .regex(
    /^[a-z0-9]+(?:[-_.][a-z0-9]+)*$/,
    'Identifiant : minuscules, chiffres, tirets (ex. « gloss-gastroscopie »)',
  )

export const niveauSchema = z.union([z.literal(1), z.literal(2), z.literal(3)])
export type Niveau = z.infer<typeof niveauSchema>

export const dateIsoSchema = z.iso.date()

export const sourceSchema = z.object({
  libelle: z.string().min(1),
  url: z.url({ protocol: /^https$/ }).optional(),
})
export type Source = z.infer<typeof sourceSchema>

/** Champs communs à tout élément de contenu pédagogique (règle de contenu n° 4). */
export const baseContenuSchema = z.object({
  id: idSchema,
  competences: z.array(competenceIdSchema).min(1),
  couvre: couvreSchema.default([]),
  niveau: niveauSchema,
  tags: z.array(z.string().min(1)).default([]),
  source: sourceSchema.optional(),
  /** Contenu à faire relire (formatrice) : apparaît dans CONTENU_A_VERIFIER.md et porte un badge dans l'app. */
  aVerifier: z.boolean().default(false),
  noteVerification: z.string().optional(),
})
export type BaseContenu = z.infer<typeof baseContenuSchema>
