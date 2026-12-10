/**
 * Écriture et lecture de la progression locale : tentatives, cartes de révision, favoris.
 */
import { useLiveQuery } from 'dexie-react-hooks'
import { examen } from '@/data'
import { statutDepuisScore } from '@/engine/maitrise'
import { noter, type Qualite } from '@/engine/srs'
import type { CarteRevision, Tentative } from '@/schemas/sauvegarde'
import { db, type BaseSama } from './index'

export type NouvelleTentative = Omit<Tentative, 'id' | 'date' | 'criteres'> & {
  /** Critères évalués par l'élément : ils reçoivent tous le score de la tentative. */
  criteres?: readonly string[]
  date?: number
}

function identifiant() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export async function enregistrerTentative(t: NouvelleTentative, base: BaseSama = db) {
  const date = t.date ?? Date.now()
  const tentative: Tentative = {
    ...t,
    id: identifiant(),
    date,
    criteres: (t.criteres ?? []).map((id) => ({
      id,
      score: t.score,
      statut: statutDepuisScore(t.score, examen.seuils),
    })),
  }
  await base.tentatives.add(tentative)
  return tentative
}

/** Met à jour (ou crée) la carte de révision espacée d'un terme ou d'une question. */
export async function noterCarte(
  id: string,
  type: CarteRevision['type'],
  q: Qualite,
  base: BaseSama = db,
  maintenant = Date.now(),
) {
  const cle = `${type}:${id}`
  const actuelle = await base.cartes.get(cle)
  const carte = noter(actuelle, { id: cle, type }, q, maintenant)
  await base.cartes.put(carte)
  return carte
}

/**
 * Après une réponse en quiz ou en jeu : une erreur crée (ou remet à zéro) la carte,
 * une bonne réponse ne fait avancer que les cartes déjà suivies.
 */
export async function suivreResultat(id: string, type: CarteRevision['type'], correct: boolean) {
  if (!correct) return noterCarte(id, type, 1)
  const existe = await db.cartes.get(`${type}:${id}`)
  return existe ? noterCarte(id, type, 4) : undefined
}

/** Identifiant de contenu d'une carte (« terme:gloss-ecg » → « gloss-ecg »). */
export function idContenuCarte(carteId: string): string {
  return carteId.slice(carteId.indexOf(':') + 1)
}

export function useTentatives(): Tentative[] | undefined {
  return useLiveQuery(() => db.tentatives.orderBy('date').toArray(), [])
}

export function useCartes(): CarteRevision[] | undefined {
  return useLiveQuery(() => db.cartes.toArray(), [])
}

export function useFavoris(type: string): Set<string> {
  const liste = useLiveQuery(() => db.favoris.where('type').equals(type).primaryKeys(), [type])
  return new Set((liste ?? []).map((k) => idContenuCarte(String(k))))
}

export async function basculerFavori(type: string, id: string) {
  const cle = `${type}:${id}`
  if (await db.favoris.get(cle)) await db.favoris.delete(cle)
  else await db.favoris.put({ id: cle, type, ajouteLe: Date.now() })
}

/** Dernière tentative de chaque élément (carnet d'erreurs). */
export function dernieresTentatives(tentatives: readonly Tentative[]): Map<string, Tentative> {
  const m = new Map<string, Tentative>()
  for (const t of tentatives) {
    const cle = `${t.module}:${t.itemId}`
    const p = m.get(cle)
    if (!p || p.date <= t.date) m.set(cle, t)
  }
  return m
}
