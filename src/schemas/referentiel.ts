import { z } from 'zod'
import { competenceIdSchema, critereIdSchema, dateIsoSchema, refElementIdSchema } from './common'

const elementSchema = z.object({
  id: refElementIdSchema,
  libelle: z.string().min(3),
  /** Clé partagée entre compétences pour une même notion (ex. identitovigilance). */
  cle: z.string().regex(/^[a-z0-9-]+$/),
})
export type ElementReferentiel = z.infer<typeof elementSchema>

const critereSchema = z.object({
  id: critereIdSchema,
  libelle: z.string().min(3),
  /** Correspondance avec la grille du Référentiel d'évaluation (RE § 3.2). */
  re: z.object({
    grille: z.boolean(),
    libelle: z.string().optional(),
    remarque: z.string().optional(),
  }),
})
export type Critere = z.infer<typeof critereSchema>

const competenceSchema = z.object({
  id: competenceIdSchema,
  numero: z.number().int().positive(),
  type: z.enum(['professionnelle', 'transversale']),
  activite: z.enum(['AT1', 'AT2']).nullable(),
  intitule: z.string().min(3),
  description: z.string().min(10),
  contexte: z.string(),
  evaluationRE: z.object({ msp: z.boolean(), entretienTechnique: z.boolean() }),
  criteres: z.array(critereSchema).min(1),
  sfTechniques: z.array(elementSchema),
  sfOrganisationnels: z.array(elementSchema),
  sfRelationnels: z.array(elementSchema),
  savoirs: z.array(elementSchema),
})
export type Competence = z.infer<typeof competenceSchema>

const activiteSchema = z.object({
  id: z.enum(['AT1', 'AT2']),
  ccp: z.enum(['CCP1', 'CCP2']),
  numero: z.number().int(),
  intitule: z.string(),
  description: z.string(),
  competences: z.array(competenceIdSchema),
  transversales: z.array(competenceIdSchema),
})
export type Activite = z.infer<typeof activiteSchema>

export const referentielSchema = z
  .object({
    meta: z.object({
      titre: z.string(),
      sigle: z.string(),
      codeTitre: z.string(),
      millesime: z.string(),
      niveau: z.number(),
      rncp: z.string(),
      rome: z.string(),
      nsf: z.string(),
      arrete: dateIsoSchema,
      parutionJO: dateIsoSchema,
      dateEffet: dateIsoSchema,
      reac: z.object({
        version: z.string(),
        dateValidation: dateIsoSchema,
        sha256: z.string().length(64),
      }),
      re: z.object({ version: z.string(), dateValidation: dateIsoSchema }),
      sources: z.array(z.object({ libelle: z.string(), url: z.url() })),
      extraitLe: dateIsoSchema,
      remarques: z.array(z.string()),
    }),
    emploi: z.object({
      definition: z.string(),
      secteurs: z.array(z.string()),
      typesEmplois: z.array(z.string()),
    }),
    activites: z.array(activiteSchema).length(2),
    competences: z.array(competenceSchema).length(10),
    glossaireREAC: z.array(z.object({ terme: z.string(), definition: z.string() })),
  })
  .superRefine((r, ctx) => {
    const ids = new Set<string>()
    for (const c of r.competences) {
      for (const el of [
        ...c.criteres,
        ...c.sfTechniques,
        ...c.sfOrganisationnels,
        ...c.sfRelationnels,
        ...c.savoirs,
      ]) {
        if (!el.id.startsWith(`${c.id}.`))
          ctx.addIssue({ code: 'custom', message: `${el.id} rangé sous ${c.id}` })
        if (ids.has(el.id))
          ctx.addIssue({ code: 'custom', message: `Identifiant en double : ${el.id}` })
        ids.add(el.id)
      }
    }
  })
export type Referentiel = z.infer<typeof referentielSchema>
