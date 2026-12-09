import { z } from 'zod'
import { dateIsoSchema, idSchema } from './common'

const heureSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Heure au format HH:MM')
/** 1 = lundi … 7 = dimanche (ISO 8601). */
const jourSchema = z.number().int().min(1).max(7)

export const LIEUX_RDV = [
  'cabinet',
  'teleconsultation',
  'domicile',
  'bloc',
  'salle-examen',
  'salle-reunion',
] as const

export const typeRdvSchema = z.object({
  id: idSchema,
  libelle: z.string(),
  dureeMin: z.number().int().positive().multipleOf(5),
  couleur: z.string().regex(/^#[0-9a-f]{6}$/i),
  lieu: z.enum(LIEUX_RDV),
  /** Consignes de préparation transmises au patient (consignes internes fictives de la structure). */
  consignes: z.array(z.string()).default([]),
  materiel: z.array(z.string()).default([]),
})
export type TypeRdv = z.infer<typeof typeRdvSchema>

const plageSchema = z.object({
  jour: jourSchema,
  debut: heureSchema,
  fin: heureSchema,
  salle: idSchema.optional(),
})

export const praticienSchema = z.object({
  id: idSchema,
  civilite: z.enum(['Dr', 'M.', 'Mme']),
  prenom: z.string(),
  nom: z.string(),
  profession: z.string(),
  specialite: z.string().optional(),
  /** Secteur conventionnel (médecins) ; null si non pertinent. */
  secteur: z.union([z.literal(1), z.literal(2)]).nullable(),
  optam: z.boolean().default(false),
  service: idSchema.optional(),
  plages: z.array(plageSchema),
  typesRdv: z.array(idSchema),
  conges: z
    .array(z.object({ du: dateIsoSchema, au: dateIsoSchema, motif: z.string() }))
    .default([]),
  /** Durée minimale d'un créneau dans l'agenda (5, 10 ou 15 min). */
  pasAgendaMin: z.union([z.literal(5), z.literal(10), z.literal(15)]),
  notes: z.array(z.string()).default([]),
})
export type Praticien = z.infer<typeof praticienSchema>

const salleSchema = z.object({
  id: idSchema,
  libelle: z.string(),
  type: z.enum([
    'consultation',
    'soins',
    'examen',
    'bloc',
    'reunion',
    'accueil',
    'archives',
    'teleconsultation',
  ]),
  equipements: z.array(z.string()).default([]),
})

export const structureSchema = z
  .object({
    id: idSchema,
    nom: z.string(),
    type: z.enum(['msp', 'centre-hospitalier', 'centre-imagerie']),
    description: z.string(),
    adresse: z.object({
      ligne: z.string(),
      codePostal: z.string().regex(/^\d{5}$/),
      ville: z.string(),
    }),
    telephone: z.string(),
    email: z.email(),
    horairesAccueil: z.array(plageSchema),
    logiciels: z.object({
      agenda: z.string(),
      dpi: z.string(),
      facturation: z.string(),
      messagerie: z.string(),
    }),
    services: z
      .array(
        z.object({
          id: idSchema,
          nom: z.string(),
          description: z.string(),
          telephone: z.string().optional(),
        }),
      )
      .default([]),
    salles: z.array(salleSchema),
    typesRdv: z.array(typeRdvSchema),
    praticiens: z.array(praticienSchema),
    /** Procédures internes et consignes de planification (fictives) : base des scénarios et des corrections. */
    procedures: z.array(z.object({ id: idSchema, titre: z.string(), regles: z.array(z.string()) })),
    rcp: z
      .object({
        jour: jourSchema,
        heure: heureSchema,
        dureeMin: z.number().int().positive(),
        salle: idSchema,
        specialites: z.array(z.string()),
        delaiInscription: z.string(),
      })
      .optional(),
  })
  .superRefine((s, ctx) => {
    const types = new Set(s.typesRdv.map((t) => t.id))
    const salles = new Set(s.salles.map((x) => x.id))
    for (const p of s.praticiens) {
      for (const t of p.typesRdv) {
        if (!types.has(t))
          ctx.addIssue({
            code: 'custom',
            message: `${s.id}/${p.id} : type de RDV inconnu « ${t} »`,
          })
      }
      for (const pl of p.plages) {
        if (pl.salle && !salles.has(pl.salle)) {
          ctx.addIssue({
            code: 'custom',
            message: `${s.id}/${p.id} : salle inconnue « ${pl.salle} »`,
          })
        }
        if (pl.debut >= pl.fin)
          ctx.addIssue({
            code: 'custom',
            message: `${s.id}/${p.id} : plage ${pl.debut}-${pl.fin} invalide`,
          })
      }
    }
    if (s.rcp && !salles.has(s.rcp.salle))
      ctx.addIssue({ code: 'custom', message: `${s.id} : salle RCP inconnue` })
  })
export type Structure = z.infer<typeof structureSchema>

export const structuresSchema = z.object({
  meta: z.object({ avertissement: z.string() }),
  structures: z.array(structureSchema).min(1),
})
export type Structures = z.infer<typeof structuresSchema>
