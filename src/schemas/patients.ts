import { z } from 'zod'
import { dateIsoSchema, idSchema } from './common'

/** Statuts de l'identité numérique (référentiel national d'identitovigilance). */
export const STATUTS_IDENTITE = ['provisoire', 'recuperee', 'validee', 'qualifiee'] as const

export const REGIMES = [
  'general',
  'agricole',
  'alsace-moselle',
  'special-sncf',
  'special-ratp',
  'special-ieg',
  'special-militaire',
  'special-marins',
  'special-clercs-notaires',
  'aucun',
] as const

export const patientSchema = z.object({
  id: idSchema,
  /** Traits stricts de l'INS. */
  traitsStricts: z.object({
    nomNaissance: z.string(),
    prenomsNaissance: z.array(z.string()).min(1),
    dateNaissance: dateIsoSchema,
    sexe: z.enum(['F', 'M']),
    lieuNaissance: z.object({
      codeInsee: z.string().regex(/^(\d{5}|2[AB]\d{3}|99\d{3})$/),
      libelle: z.string(),
    }),
  }),
  traitsComplementaires: z
    .object({ nomUtilise: z.string().optional(), prenomUtilise: z.string().optional() })
    .default({}),
  /** NIR (13 chiffres + clé) ; null si non connu (ex. patient étranger, AME). Données fictives. */
  nir: z
    .string()
    .regex(/^[12]\d{4}(\d{2}|2[AB])\d{6}\d{2}$/)
    .nullable(),
  statutIdentite: z.enum(STATUTS_IDENTITE),
  coordonnees: z.object({
    adresse: z.string(),
    codePostal: z.string(),
    ville: z.string(),
    telephone: z.string(),
    email: z.email().optional(),
  }),
  langue: z.string().default('fr'),
  personneConfiance: z
    .object({ nom: z.string(), lien: z.string(), telephone: z.string() })
    .optional(),
  personneAPrevenir: z
    .object({ nom: z.string(), lien: z.string(), telephone: z.string() })
    .optional(),
  medecinTraitant: z.object({ nom: z.string(), structureId: idSchema.optional() }).nullable(),
  droits: z.object({
    regime: z.enum(REGIMES),
    caisse: z.string().optional(),
    finDroits: dateIsoSchema.optional(),
    ald: z.array(z.object({ libelle: z.string(), jusquAu: dateIsoSchema.optional() })).default([]),
    c2s: z.object({ avecParticipation: z.boolean(), jusquAu: dateIsoSchema }).optional(),
    ame: z.object({ jusquAu: dateIsoSchema }).optional(),
    accidentTravail: z.object({ date: dateIsoSchema, employeur: z.string() }).optional(),
    maternite: z.object({ datePrevueAccouchement: dateIsoSchema }).optional(),
    amc: z
      .object({
        organisme: z.string(),
        numeroAdherent: z.string(),
        tiersPayant: z.boolean(),
        jusquAu: dateIsoSchema,
      })
      .optional(),
  }),
  protection: z
    .object({
      type: z.enum(['tutelle', 'curatelle', 'habilitation-familiale']),
      representant: z.string(),
    })
    .optional(),
  handicap: z.array(z.string()).default([]),
  situations: z.array(z.string()).default([]),
  notes: z.array(z.string()).default([]),
})
export type Patient = z.infer<typeof patientSchema>
