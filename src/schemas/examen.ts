import { z } from 'zod'
import { competenceIdSchema } from './common'

const sousPartieSchema = z.object({
  id: z.string(),
  libelle: z.string(),
  dureeMin: z.number().positive(),
  description: z.string().optional(),
})

const epreuveSchema = z
  .object({
    id: z.string(),
    type: z.enum(['ecrit', 'oral', 'entretien-technique', 'entretien-final']),
    libelle: z.string(),
    dureeMin: z.number().positive(),
    description: z.string(),
    competencesEvaluees: z.array(competenceIdSchema),
    sousParties: z.array(sousPartieSchema).default([]),
  })
  .superRefine((e, ctx) => {
    if (e.sousParties.length) {
      const somme = e.sousParties.reduce((s, p) => s + p.dureeMin, 0)
      if (somme !== e.dureeMin) {
        ctx.addIssue({
          code: 'custom',
          message: `${e.id} : sous-parties = ${somme} min ≠ ${e.dureeMin} min`,
        })
      }
    }
  })
export type Epreuve = z.infer<typeof epreuveSchema>

const formatSchema = z
  .object({
    id: z.enum(['session-titre', 'ccp1', 'ccp2', 'entretien-final']),
    libelle: z.string(),
    description: z.string(),
    dureeTotaleMin: z.number().positive(),
    source: z.object({ libelle: z.string(), page: z.string().optional() }),
    epreuves: z.array(epreuveSchema).min(1),
  })
  .superRefine((f, ctx) => {
    const somme = f.epreuves.reduce((s, e) => s + e.dureeMin, 0)
    if (somme !== f.dureeTotaleMin) {
      ctx.addIssue({
        code: 'custom',
        message: `${f.id} : épreuves = ${somme} min ≠ durée totale ${f.dureeTotaleMin} min`,
      })
    }
  })
export type FormatExamen = z.infer<typeof formatSchema>

export const examenSchema = z.object({
  meta: z.object({ description: z.string(), miseAJour: z.iso.date() }),
  /** Mention affichée sur chaque examen blanc. */
  mention: z.string(),
  /** Seuils de statut par critère : score ≥ atteint → « atteint » ; ≥ partiel → « partiel » ; sinon « non atteint ». */
  seuils: z
    .object({ atteint: z.number().min(0).max(1), partiel: z.number().min(0).max(1) })
    .refine(
      (s) => s.partiel < s.atteint,
      'Le seuil « partiel » doit être inférieur au seuil « atteint »',
    ),
  formats: z.array(formatSchema).min(1),
})
export type Examen = z.infer<typeof examenSchema>
