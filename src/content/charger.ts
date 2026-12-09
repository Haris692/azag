/**
 * Chargement du contenu pédagogique dans le navigateur.
 * Chaque fichier JSON devient un chunk séparé (chargé à la demande, puis mis en cache
 * par le service worker) ; les éléments sont analysés avec le même schéma que le build.
 */
import type { z } from 'zod'
import { COLLECTIONS, versItemCouvrant, type CollectionId, type ElementDe } from './collections'
import type { ItemCouvrant } from '@/engine/coverage'

const fichiers = import.meta.glob<unknown>('./**/*.json', { import: 'default' })

function cheminsDe(dossier: string): string[] {
  const prefixe = `./${dossier}/`
  return Object.keys(fichiers)
    .filter((p) => p.startsWith(prefixe) && !p.slice(prefixe.length).includes('/'))
    .sort()
}

const cache = new Map<CollectionId, Promise<unknown[]>>()

export function chargerCollection<C extends CollectionId>(id: C): Promise<ElementDe<C>[]> {
  let p = cache.get(id)
  if (!p) {
    const { dossier, schema } = COLLECTIONS[id]
    p = Promise.all(
      cheminsDe(dossier).map(async (chemin) => {
        const charge = fichiers[chemin]
        const brut = charge ? await charge() : []
        return (Array.isArray(brut) ? brut : []).map((el) => (schema as z.ZodType).parse(el))
      }),
    ).then((parFichier) => parFichier.flat())
    cache.set(id, p)
  }
  return p as Promise<ElementDe<C>[]>
}

export async function chargerItemsCouvrants(): Promise<ItemCouvrant[]> {
  const ids = Object.keys(COLLECTIONS) as CollectionId[]
  const listes = await Promise.all(ids.map(async (id) => (await chargerCollection(id)).map((el) => versItemCouvrant(id, el))))
  return listes.flat()
}

/** Nombre d'éléments par collection (page Couverture, tableau de bord). */
export async function compterContenu(): Promise<Record<CollectionId, number>> {
  const ids = Object.keys(COLLECTIONS) as CollectionId[]
  const n = await Promise.all(ids.map(async (id) => [id, (await chargerCollection(id)).length] as const))
  return Object.fromEntries(n) as Record<CollectionId, number>
}
