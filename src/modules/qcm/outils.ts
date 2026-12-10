import { indexReglementaire } from '@/data'
import { resoudreModele } from '@/engine/modele'
import { referencesCitees } from '@/engine/reglementaire'
import type { Question, SousQuestion } from '@/schemas/questions'

/** Texte d'une question avec valeurs réglementaires et variables du cas remplacées. */
export function texteQ(texte: string, variables: Readonly<Record<string, number>>) {
  return resoudreModele(texte, indexReglementaire, variables)
}

export const LIBELLES_TYPES: Record<Question['type'], string> = {
  'choix-unique': 'Choix unique',
  'choix-multiple': 'Choix multiple',
  'vrai-faux': 'Vrai ou faux',
  appariement: 'Appariement',
  'texte-a-trous': 'Texte à trous',
  ordre: 'Remettre dans l’ordre',
  'mini-cas': 'Mini-cas',
  calcul: 'Calcul',
  canal: 'Quel canal ?',
}

/** Textes d'une question (pour les liens glossaire et les valeurs réglementaires citées). */
export function textesQuestion(q: Question | SousQuestion): string[] {
  const base = [q.enonce, q.explication]
  if (q.type === 'calcul') base.push(q.formule, ...q.etapes)
  if (q.type === 'mini-cas') base.push(q.contexte, ...q.questions.flatMap(textesQuestion))
  return base
}

/** Une valeur réglementaire citée est-elle encore « à vérifier » ? */
export function citeValeurAVerifier(q: Question): boolean {
  return textesQuestion(q)
    .flatMap(referencesCitees)
    .some((id) => indexReglementaire.get(id)?.aVerifier)
}

/** Critères évalués par une question, sous-questions comprises. */
export function criteresDe(q: Question): string[] {
  const sous = q.type === 'mini-cas' ? q.questions.flatMap((s) => s.criteres) : []
  return [...new Set([...q.criteres, ...sous])]
}

export type ModeQcm = 'libre' | 'chrono' | 'erreurs' | 'srs'
