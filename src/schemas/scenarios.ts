import { z } from 'zod'
import { baseContenuSchema, critereIdSchema, idSchema } from './common'

/** Effet d'un choix sur un critère de performance : +1 (bonne pratique), 0, -1 (erreur). */
const effetSchema = z.object({
  critere: critereIdSchema,
  delta: z.union([z.literal(-2), z.literal(-1), z.literal(0), z.literal(1), z.literal(2)]),
  commentaire: z.string().min(5),
})

const noeudSchema = z.object({
  locuteur: z.enum(['patient', 'tiers', 'professionnel', 'narrateur']),
  texte: z.string().min(1),
  voix: z
    .object({
      lang: z.enum(['fr-FR', 'en-GB', 'en-US']),
      debit: z.number().min(0.5).max(1.5).optional(),
    })
    .optional(),
  choix: z
    .array(
      z.object({
        texte: z.string().min(1),
        suivant: idSchema,
        effets: z.array(effetSchema).default([]),
      }),
    )
    .default([]),
  /** Nœud terminal : fin du scénario, avec un message de clôture. */
  fin: z.boolean().default(false),
})

/** Scénario d'accueil physique ou téléphonique à embranchements (CP1, CT1). */
export const scenarioAccueilSchema = baseContenuSchema
  .extend({
    titre: z.string(),
    canal: z.enum(['physique', 'telephone', 'simultane']),
    langue: z.enum(['fr', 'en']).default('fr'),
    structureId: idSchema,
    patientId: idSchema.optional(),
    contexte: z.string(),
    dureeMaxSec: z.number().int().positive(),
    debut: idSchema,
    noeuds: z.record(idSchema, noeudSchema),
    /** Fiche « message téléphonique » attendue, vérifiée automatiquement. */
    ficheMessage: z
      .object({
        qui: z.string(),
        coordonnees: z.string(),
        objet: z.string(),
        urgence: z.enum(['urgent', 'normal', 'information']),
        actionAttendue: z.string(),
      })
      .optional(),
  })
  .superRefine((s, ctx) => {
    if (!s.noeuds[s.debut])
      ctx.addIssue({ code: 'custom', message: `${s.id} : nœud de début « ${s.debut} » absent` })
    let fins = 0
    for (const [id, n] of Object.entries(s.noeuds)) {
      if (n.fin) fins++
      if (!n.fin && n.choix.length === 0)
        ctx.addIssue({ code: 'custom', message: `${s.id}/${id} : ni choix ni fin` })
      for (const c of n.choix) {
        if (!s.noeuds[c.suivant])
          ctx.addIssue({
            code: 'custom',
            message: `${s.id}/${id} : nœud suivant « ${c.suivant} » absent`,
          })
      }
    }
    if (!fins) ctx.addIssue({ code: 'custom', message: `${s.id} : aucun nœud de fin` })
  })
export type ScenarioAccueil = z.infer<typeof scenarioAccueilSchema>

const rdvSchema = z.object({
  id: idSchema,
  praticienId: idSchema,
  patientId: idSchema,
  typeRdvId: idSchema,
  debut: z.iso.datetime({ local: true }),
  dureeMin: z.number().int().positive(),
  salleId: idSchema.optional(),
  statut: z.enum(['prevu', 'confirme', 'arrive', 'absent', 'annule']).default('prevu'),
  notes: z.string().optional(),
})

/** Objectif vérifiable d'un scénario d'agenda, relié à un critère du REAC. */
const objectifAgendaSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('rdv-cree'),
    critere: critereIdSchema,
    patientId: idSchema,
    praticienIds: z.array(idSchema).min(1),
    typeRdvId: idSchema,
    apres: z.iso.datetime({ local: true }).optional(),
    avant: z.iso.datetime({ local: true }).optional(),
    joursSemaine: z.array(z.number().int().min(1).max(7)).optional(),
    plageHoraire: z.object({ debut: z.string(), fin: z.string() }).optional(),
  }),
  z.object({ type: z.literal('aucun-chevauchement'), critere: critereIdSchema }),
  z.object({ type: z.literal('disponibilites-respectees'), critere: critereIdSchema }),
  z.object({
    type: z.literal('ordre-actes'),
    critere: critereIdSchema,
    patientId: idSchema,
    typesRdvDansLOrdre: z.array(idSchema).min(2),
    delaiMinHeures: z.number().min(0).default(0),
  }),
  z.object({
    type: z.literal('rdv-deplace-ou-annule'),
    critere: critereIdSchema,
    rdvIds: z.array(idSchema).min(1),
  }),
  z.object({ type: z.literal('tracabilite'), critere: critereIdSchema }),
  z.object({
    type: z.literal('professionnel-informe'),
    critere: critereIdSchema,
    praticienIds: z.array(idSchema),
  }),
  z.object({
    type: z.literal('consignes-transmises'),
    critere: critereIdSchema,
    patientId: idSchema,
  }),
])
export type ObjectifAgenda = z.infer<typeof objectifAgendaSchema>

/** Scénario d'agenda et de prise de rendez-vous (CP2). */
export const scenarioAgendaSchema = baseContenuSchema.extend({
  titre: z.string(),
  structureId: idSchema,
  dateReference: z.iso.date(),
  consigne: z.string(),
  planningInitial: z.array(rdvSchema).default([]),
  demandes: z
    .array(
      z.object({
        id: idSchema,
        canal: z.enum(['face-a-face', 'telephone', 'mail', 'repondeur']),
        patientId: idSchema,
        texte: z.string(),
      }),
    )
    .default([]),
  objectifs: z.array(objectifAgendaSchema).min(1),
})
export type ScenarioAgenda = z.infer<typeof scenarioAgendaSchema>
