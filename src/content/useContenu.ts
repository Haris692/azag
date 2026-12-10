import { use } from 'react'
import { chargerCollection } from './charger'
import type { CollectionId, ElementDe } from './collections'

/**
 * Lit une collection de contenu (suspend le rendu pendant le chargement : la page est
 * enveloppée dans un <Suspense> par le Layout). La promesse est mise en cache par chargerCollection.
 */
export function useCollection<C extends CollectionId>(id: C): ElementDe<C>[] {
  return use(chargerCollection(id))
}
