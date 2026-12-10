import { z } from 'zod'

/** Statut d'un critère de performance après un exercice. */
export const statutCritereSchema = z.enum(['atteint', 'partiel', 'non-atteint'])
export type StatutCritere = z.infer<typeof statutCritereSchema>

export const resultatCritereSchema = z.object({
  id: z.string(),
  statut: statutCritereSchema,
  score: z.number().min(0).max(1),
  commentaire: z.string().optional(),
})
export type ResultatCritere = z.infer<typeof resultatCritereSchema>

const horodatage = z.number().int().nonnegative()

export const tentativeSchema = z.object({
  id: z.string(),
  itemId: z.string(),
  module: z.string(),
  date: horodatage,
  correct: z.boolean().nullable(),
  score: z.number().min(0).max(1),
  criteres: z.array(resultatCritereSchema).default([]),
  /** Compétences travaillées par l'élément (statistiques par compétence). */
  competences: z.array(z.string()).default([]),
  dureeMs: z.number().nonnegative().optional(),
  details: z.unknown().optional(),
})
export type Tentative = z.infer<typeof tentativeSchema>

export const carteSchema = z.object({
  id: z.string(),
  type: z.enum(['terme', 'question']),
  facilite: z.number().min(1.3),
  intervalleJours: z.number().nonnegative(),
  repetitions: z.number().int().nonnegative(),
  echeance: horodatage,
  derniere: horodatage.optional(),
})
export type CarteRevision = z.infer<typeof carteSchema>

export const sessionSchema = z.object({
  id: z.string(),
  module: z.string(),
  refId: z.string().optional(),
  debut: horodatage,
  fin: horodatage.optional(),
  score: z.number().min(0).max(1).optional(),
  criteres: z.array(resultatCritereSchema).default([]),
  details: z.unknown().optional(),
})
export type SessionExercice = z.infer<typeof sessionSchema>

export const brouillonSchema = z.object({
  id: z.string(),
  module: z.string(),
  refId: z.string().optional(),
  contenu: z.unknown(),
  maj: horodatage,
})
export type Brouillon = z.infer<typeof brouillonSchema>

export const audioMetaSchema = z.object({
  id: z.string(),
  sessionId: z.string().optional(),
  libelle: z.string().optional(),
  date: horodatage,
  mime: z.string(),
  dureeMs: z.number().nonnegative().optional(),
  transcription: z.string().optional(),
})
export type AudioMeta = z.infer<typeof audioMetaSchema>
export type EnregistrementAudio = AudioMeta & { blob: Blob }

export const favoriSchema = z.object({ id: z.string(), type: z.string(), ajouteLe: horodatage })
export type Favori = z.infer<typeof favoriSchema>

export const parametreSchema = z.object({ cle: z.string(), valeur: z.unknown() })
export type Parametre = z.infer<typeof parametreSchema>

export const ficheDPSchema = z.object({
  id: z.string(),
  competence: z.string(),
  titre: z.string(),
  contexte: z.string().default(''),
  actions: z.string().default(''),
  moyens: z.string().default(''),
  avecQui: z.string().default(''),
  resultat: z.string().default(''),
  bilan: z.string().default(''),
  maj: horodatage,
})
export type FicheDP = z.infer<typeof ficheDPSchema>

export const SCHEMA_VERSION = 1

/** Fichier d'export complet de la progression (Paramètres → Exporter). */
export const sauvegardeSchema = z.object({
  application: z.literal('sama-trainer'),
  schemaVersion: z.number().int().min(1).max(SCHEMA_VERSION),
  exporteLe: z.iso.datetime(),
  preferences: z.record(z.string(), z.string()).default({}),
  tables: z.object({
    tentatives: z.array(tentativeSchema).default([]),
    cartes: z.array(carteSchema).default([]),
    sessions: z.array(sessionSchema).default([]),
    brouillons: z.array(brouillonSchema).default([]),
    favoris: z.array(favoriSchema).default([]),
    parametres: z.array(parametreSchema).default([]),
    dp: z.array(ficheDPSchema).default([]),
  }),
  audio: z.array(audioMetaSchema.extend({ base64: z.string() })).default([]),
})
export type Sauvegarde = z.infer<typeof sauvegardeSchema>
