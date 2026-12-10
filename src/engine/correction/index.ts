/**
 * Correction des questions (tous types) : score entre 0 et 1, réussite, réponse attendue.
 * Pur et testable : la valeur attendue d'un calcul passe par le moteur de formules.
 */
import { evaluer, lireNombre, reponseCorrecte, type ContexteFormule } from '@/engine/formule'
import { egalSaisie } from '@/lib/texte'
import type { Canal, Question, SousQuestion } from '@/schemas/questions'

export type Reponse =
  | { type: 'choix-unique'; choix: string | null }
  | { type: 'choix-multiple'; choix: string[] }
  | { type: 'vrai-faux'; valeur: boolean | null }
  | { type: 'appariement'; paires: Record<string, string> }
  | { type: 'texte-a-trous'; trous: Record<string, string> }
  | { type: 'ordre'; elements: string[] }
  | { type: 'calcul'; saisie: string }
  | { type: 'canal'; canaux: Canal[] }
  | { type: 'mini-cas'; reponses: Record<string, Reponse> }

export interface Correction {
  score: number
  correct: boolean
  /** Détail par élément (choix, paire, trou, position, sous-question) : juste ou non. */
  details: Record<string, boolean>
  /** Calcul : valeur attendue. */
  attendu?: number
}

type QuestionCorrigeable = Question | (SousQuestion & { id?: string })

/** Réponse vide adaptée au type de question (état initial du formulaire). */
export function reponseVide(q: QuestionCorrigeable): Reponse {
  switch (q.type) {
    case 'choix-unique':
      return { type: q.type, choix: null }
    case 'choix-multiple':
      return { type: q.type, choix: [] }
    case 'vrai-faux':
      return { type: q.type, valeur: null }
    case 'appariement':
      return { type: q.type, paires: {} }
    case 'texte-a-trous':
      return { type: q.type, trous: {} }
    case 'ordre':
      return { type: q.type, elements: [] }
    case 'calcul':
      return { type: q.type, saisie: '' }
    case 'canal':
      return { type: q.type, canaux: [] }
    case 'mini-cas':
      return {
        type: q.type,
        reponses: Object.fromEntries(q.questions.map((s) => [s.id, reponseVide(s)])),
      }
  }
}

/** Une réponse est-elle complète (bouton « Valider » actif) ? */
export function reponseComplete(q: QuestionCorrigeable, r: Reponse): boolean {
  if (q.type !== r.type) return false
  switch (r.type) {
    case 'choix-unique':
      return r.choix !== null
    case 'choix-multiple':
      return r.choix.length > 0
    case 'vrai-faux':
      return r.valeur !== null
    case 'appariement':
      return q.type === 'appariement' && q.paires.every((p) => r.paires[p.gauche])
    case 'texte-a-trous':
      return q.type === 'texte-a-trous' && q.trous.every((t) => (r.trous[t.id] ?? '').trim() !== '')
    case 'ordre':
      return q.type === 'ordre' && r.elements.length === q.elements.length
    case 'calcul':
      return lireNombre(r.saisie) !== null
    case 'canal':
      return r.canaux.length > 0
    case 'mini-cas':
      return (
        q.type === 'mini-cas' &&
        q.questions.every((s) => {
          const sr = r.reponses[s.id]
          return sr !== undefined && reponseComplete(s, sr)
        })
      )
  }
}

/** Sélection multiple : (bonnes cochées − mauvaises cochées) / nombre de bonnes, borné à 0. */
function scoreMultiple(
  attendues: readonly string[],
  cochees: readonly string[],
  tous: readonly string[],
) {
  const ok = new Set(attendues)
  const coche = new Set(cochees)
  const details: Record<string, boolean> = {}
  for (const id of tous) details[id] = ok.has(id) === coche.has(id)
  const bonnes = cochees.filter((c) => ok.has(c)).length
  const mauvaises = cochees.filter((c) => !ok.has(c)).length
  const score = Math.max(0, (bonnes - mauvaises) / ok.size)
  const correct = bonnes === ok.size && mauvaises === 0
  return { score: correct ? 1 : score, correct, details }
}

export function valeurAttendue(
  q: Extract<QuestionCorrigeable, { type: 'calcul' }>,
  reg: ContexteFormule['reg'],
) {
  return evaluer(q.formule, { variables: q.variables, reg })
}

export function corriger(
  q: QuestionCorrigeable,
  r: Reponse,
  reg: ContexteFormule['reg'],
): Correction {
  if (q.type !== r.type) return { score: 0, correct: false, details: {} }
  switch (q.type) {
    case 'choix-unique': {
      const ok = r.type === 'choix-unique' && r.choix === q.reponse
      return {
        score: ok ? 1 : 0,
        correct: ok,
        details: Object.fromEntries(q.choix.map((c) => [c.id, c.id === q.reponse])),
      }
    }
    case 'choix-multiple':
      return scoreMultiple(
        q.reponses,
        r.type === 'choix-multiple' ? r.choix : [],
        q.choix.map((c) => c.id),
      )
    case 'vrai-faux': {
      const ok = r.type === 'vrai-faux' && r.valeur === q.reponse
      return { score: ok ? 1 : 0, correct: ok, details: {} }
    }
    case 'appariement': {
      const paires = r.type === 'appariement' ? r.paires : {}
      const details = Object.fromEntries(
        q.paires.map((p) => [p.gauche, paires[p.gauche] === p.droite]),
      )
      const justes = Object.values(details).filter(Boolean).length
      return { score: justes / q.paires.length, correct: justes === q.paires.length, details }
    }
    case 'texte-a-trous': {
      const saisies = r.type === 'texte-a-trous' ? r.trous : {}
      const details = Object.fromEntries(
        q.trous.map((t) => [
          t.id,
          t.reponses.some((attendu) => egalSaisie(saisies[t.id] ?? '', attendu)),
        ]),
      )
      const justes = Object.values(details).filter(Boolean).length
      return { score: justes / q.trous.length, correct: justes === q.trous.length, details }
    }
    case 'ordre': {
      const elements = r.type === 'ordre' ? r.elements : []
      const details = Object.fromEntries(q.elements.map((e, i) => [e, elements[i] === e]))
      const justes = Object.values(details).filter(Boolean).length
      return { score: justes / q.elements.length, correct: justes === q.elements.length, details }
    }
    case 'calcul': {
      const attendu = valeurAttendue(q, reg)
      const saisie = r.type === 'calcul' ? lireNombre(r.saisie) : null
      const ok = saisie !== null && reponseCorrecte(saisie, attendu, q.tolerance)
      return { score: ok ? 1 : 0, correct: ok, details: {}, attendu }
    }
    case 'canal':
      return scoreMultiple(q.reponses, r.type === 'canal' ? r.canaux : [], q.canauxProposes)
    case 'mini-cas': {
      const reponses = r.type === 'mini-cas' ? r.reponses : {}
      const parSq = q.questions.map((s) => {
        const sr = reponses[s.id]
        // une sous-question hérite des variables du cas
        const sv = { ...s, variables: { ...q.variables, ...s.variables } }
        return [
          s.id,
          sr ? corriger(sv, sr, reg) : { score: 0, correct: false, details: {} },
        ] as const
      })
      const score = parSq.reduce((acc, [, c]) => acc + c.score, 0) / q.questions.length
      return {
        score,
        correct: parSq.every(([, c]) => c.correct),
        details: Object.fromEntries(parSq.map(([id, c]) => [id, c.correct])),
      }
    }
  }
}

const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2, minimumFractionDigits: 0 })

export function formaterResultat(
  valeur: number,
  unite: 'EUR' | 'pourcentage' | 'jours' | 'nombre',
) {
  switch (unite) {
    case 'EUR':
      return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(valeur)
    case 'pourcentage':
      return `${nf.format(valeur)}\u00a0%`
    case 'jours':
      return `${nf.format(valeur)}\u00a0jour${Math.abs(valeur) > 1 ? 's' : ''}`
    case 'nombre':
      return nf.format(valeur)
  }
}

/** Réponse attendue en texte (dos des flashcards « question », corrigé rapide). */
export function texteReponseAttendue(
  q: QuestionCorrigeable,
  reg: ContexteFormule['reg'],
  libelleCanal: (c: Canal) => string,
): string {
  switch (q.type) {
    case 'choix-unique':
      return q.choix.find((c) => c.id === q.reponse)?.texte ?? ''
    case 'choix-multiple':
      return q.choix
        .filter((c) => q.reponses.includes(c.id))
        .map((c) => c.texte)
        .join(' · ')
    case 'vrai-faux':
      return q.reponse ? 'Vrai' : 'Faux'
    case 'appariement':
      return q.paires.map((p) => `${p.gauche} → ${p.droite}`).join(' · ')
    case 'texte-a-trous':
      return q.trous.map((t) => t.reponses[0]).join(' · ')
    case 'ordre':
      return q.elements.map((e, i) => `${i + 1}. ${e}`).join(' · ')
    case 'calcul':
      return formaterResultat(valeurAttendue(q, reg), q.unite)
    case 'canal':
      return q.reponses.map(libelleCanal).join(' ou ')
    case 'mini-cas':
      return q.questions
        .map((s) =>
          texteReponseAttendue(
            { ...s, variables: { ...q.variables, ...s.variables } },
            reg,
            libelleCanal,
          ),
        )
        .join(' | ')
  }
}
