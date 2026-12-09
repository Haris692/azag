import { z } from 'zod'
import { baseContenuSchema, critereIdSchema, idSchema } from './common'

const choixSchema = z.object({ id: z.string().min(1), texte: z.string().min(1) })

/** Canaux de transmission proposés dans les questions « quel canal ? » (CP4). */
export const CANAUX = {
  'messagerie-securisee': 'Messagerie sécurisée de santé',
  email: 'Courriel classique',
  courrier: 'Courrier postal',
  telephone: 'Téléphone',
  'note-interne': 'Note ou message interne',
  dpi: 'Dossier patient informatisé (DPI)',
  'mon-espace-sante': 'Mon espace santé (DMP)',
  'remise-en-main-propre': 'Remise en main propre',
} as const
export type Canal = keyof typeof CANAUX
const canaux = Object.keys(CANAUX) as [Canal, ...Canal[]]

/** Champs communs aux questions (sans les champs de contenu, pour les sous-questions de mini-cas). */
const coeurQuestion = {
  enonce: z.string().min(5),
  explication: z.string().min(10),
  /** Termes du glossaire liés (identifiants). */
  glossaire: z.array(idSchema).default([]),
  /** Critères de performance évalués par la question. */
  criteres: z.array(critereIdSchema).default([]),
}

const choixUnique = z.object({
  type: z.literal('choix-unique'),
  ...coeurQuestion,
  choix: z.array(choixSchema).min(2),
  reponse: z.string(),
})
const choixMultiple = z.object({
  type: z.literal('choix-multiple'),
  ...coeurQuestion,
  choix: z.array(choixSchema).min(3),
  reponses: z.array(z.string()).min(1),
})
const vraiFaux = z.object({ type: z.literal('vrai-faux'), ...coeurQuestion, reponse: z.boolean() })
const appariement = z.object({
  type: z.literal('appariement'),
  ...coeurQuestion,
  paires: z.array(z.object({ gauche: z.string(), droite: z.string() })).min(3),
})
/** Texte à trous : chaque trou est noté [[id]] dans le texte. */
const texteATrous = z.object({
  type: z.literal('texte-a-trous'),
  ...coeurQuestion,
  texte: z.string(),
  trous: z
    .array(
      z.object({
        id: z.string(),
        reponses: z.array(z.string()).min(1),
        choix: z.array(z.string()).optional(),
      }),
    )
    .min(1),
})
const ordre = z.object({
  type: z.literal('ordre'),
  ...coeurQuestion,
  /** Éléments dans l'ordre correct ; l'app les mélange. */
  elements: z.array(z.string()).min(3),
})
/**
 * Calcul : la réponse attendue est calculée par une formule qui référence les valeurs
 * réglementaires (« reg:<id> ») et des variables du cas. Jamais de résultat écrit en dur.
 */
const calcul = z.object({
  type: z.literal('calcul'),
  ...coeurQuestion,
  variables: z.record(z.string().regex(/^[a-z][a-zA-Z0-9]*$/), z.number()).default({}),
  formule: z.string().min(1),
  unite: z.enum(['EUR', 'pourcentage', 'jours', 'nombre']),
  tolerance: z.number().min(0).default(0.01),
  /** Étapes du raisonnement affichées dans la correction (texte avec {{reg:…}} et {{var:…}}). */
  etapes: z.array(z.string()).default([]),
})
const quelCanal = z.object({
  type: z.literal('canal'),
  ...coeurQuestion,
  information: z.string(),
  canauxProposes: z.array(z.enum(canaux)).min(2),
  reponses: z.array(z.enum(canaux)).min(1),
})

const sousQuestion = z.discriminatedUnion('type', [
  choixUnique,
  choixMultiple,
  vraiFaux,
  appariement,
  texteATrous,
  ordre,
  calcul,
  quelCanal,
])
export type SousQuestion = z.infer<typeof sousQuestion>

const miniCas = z.object({
  type: z.literal('mini-cas'),
  ...coeurQuestion,
  contexte: z.string().min(20),
  questions: z.array(sousQuestion.and(z.object({ id: z.string() }))).min(2),
})

const corps = z.discriminatedUnion('type', [
  choixUnique,
  choixMultiple,
  vraiFaux,
  appariement,
  texteATrous,
  ordre,
  calcul,
  quelCanal,
  miniCas,
])

export const questionSchema = z.intersection(baseContenuSchema, corps).superRefine((q, ctx) => {
  const err = (message: string) => ctx.addIssue({ code: 'custom', message: `${q.id} : ${message}` })
  const verifierChoix = (choix: { id: string }[], reponses: string[]) => {
    const ids = new Set(choix.map((c) => c.id))
    if (ids.size !== choix.length) err('identifiants de choix en double')
    for (const r of reponses) if (!ids.has(r)) err(`réponse « ${r} » absente des choix`)
  }
  if (q.type === 'choix-unique') verifierChoix(q.choix, [q.reponse])
  if (q.type === 'choix-multiple') verifierChoix(q.choix, q.reponses)
  if (q.type === 'texte-a-trous') {
    for (const t of q.trous)
      if (!q.texte.includes(`[[${t.id}]]`)) err(`trou [[${t.id}]] absent du texte`)
  }
  if (q.type === 'canal') {
    for (const r of q.reponses) if (!q.canauxProposes.includes(r)) err(`canal « ${r} » non proposé`)
  }
})
export type Question = z.infer<typeof questionSchema>
export type TypeQuestion = Question['type']
export const questionsFichierSchema = z.array(questionSchema)
