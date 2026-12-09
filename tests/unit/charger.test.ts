import { describe, expect, it } from 'vitest'
import { chargerCollection, chargerItemsCouvrants, compterContenu } from '@/content/charger'
import { COLLECTIONS } from '@/content/collections'

describe('chargement du contenu dans le navigateur', () => {
  it('charge chaque collection (tableau, éventuellement vide)', async () => {
    for (const id of Object.keys(COLLECTIONS) as (keyof typeof COLLECTIONS)[]) {
      expect(Array.isArray(await chargerCollection(id))).toBe(true)
    }
    const n = await compterContenu()
    expect(Object.keys(n).sort()).toEqual(Object.keys(COLLECTIONS).sort())
    const items = await chargerItemsCouvrants()
    expect(items.length).toBe(Object.values(n).reduce((a, b) => a + b, 0))
  })
})
