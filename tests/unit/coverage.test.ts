import { describe, expect, it } from 'vitest'
import { referentiel } from '@/data'
import { calculerCouverture, taux, type ItemCouvrant } from '@/engine/coverage'

const item = (
  p: Partial<ItemCouvrant> & Pick<ItemCouvrant, 'id' | 'competences' | 'couvre'>,
): ItemCouvrant => ({ collection: 'test', ...p })

describe('calculerCouverture', () => {
  it('sans contenu, rien n’est couvert', () => {
    const c = calculerCouverture(referentiel, [])
    expect(c.global.couverts).toBe(0)
    expect(c.global.total).toBeGreaterThan(300)
    expect(c.erreurs).toEqual([])
    expect(c.competences).toHaveLength(10)
    expect(taux(c.global)).toBe(0)
  })

  it('compte un identifiant exact et les critères d’une question', () => {
    const c = calculerCouverture(referentiel, [
      item({ id: 'q1', competences: ['CP1'], couvre: ['CP1.SFT1'], criteres: ['CP1.CR1'] }),
    ])
    expect(c.parElement.get('CP1.SFT1')).toEqual(['q1'])
    expect(c.parElement.get('CP1.CR1')).toEqual(['q1'])
    const cp1 = c.competences.find((x) => x.id === 'CP1')
    expect(cp1?.rubriques.sfTechniques.couverts).toBe(1)
    expect(cp1?.rubriques.criteres.couverts).toBe(1)
    expect(c.global.couverts).toBe(2)
  })

  it('une clé partagée couvre la notion dans chacune des compétences de l’élément, pas ailleurs', () => {
    // Trouver une clé présente dans au moins deux compétences.
    const parCle = new Map<string, Set<string>>()
    for (const cp of referentiel.competences) {
      for (const el of [
        ...cp.sfTechniques,
        ...cp.sfOrganisationnels,
        ...cp.sfRelationnels,
        ...cp.savoirs,
      ]) {
        parCle.set(el.cle, (parCle.get(el.cle) ?? new Set()).add(cp.id))
      }
    }
    const [cle, cps] = [...parCle].find(([, s]) => s.size >= 2) ?? []
    expect(cle).toBeDefined()
    const [a, b] = [...(cps ?? [])] as [
      ItemCouvrant['competences'][number],
      ItemCouvrant['competences'][number],
    ]
    const c = calculerCouverture(referentiel, [
      item({ id: 't1', competences: [a], couvre: [`cle:${cle}`] }),
    ])
    const couvertes = c.competences.filter((x) => x.total.couverts > 0).map((x) => x.id)
    expect(couvertes).toEqual([a])
    const c2 = calculerCouverture(referentiel, [
      item({ id: 't1', competences: [a, b], couvre: [`cle:${cle}`] }),
    ])
    expect(
      c2.competences
        .filter((x) => x.total.couverts > 0)
        .map((x) => x.id)
        .sort(),
    ).toEqual([a, b].sort())
  })

  it('ne compte pas deux fois le même contenu pour un élément', () => {
    const c = calculerCouverture(referentiel, [
      item({ id: 'q1', competences: ['CP1'], couvre: ['CP1.SFT1', 'CP1.SFT1'] }),
    ])
    expect(c.parElement.get('CP1.SFT1')).toEqual(['q1'])
  })

  it('signale les références inconnues ou hors compétence', () => {
    const c = calculerCouverture(referentiel, [
      item({ id: 'a', competences: ['CP1'], couvre: ['CP1.SFT999'] }),
      item({ id: 'b', competences: ['CP1'], couvre: ['CP2.SFT1'] }),
      item({ id: 'c', competences: ['CP1'], couvre: ['cle:notion-qui-n-existe-pas'] }),
    ])
    expect(c.erreurs).toHaveLength(3)
    expect(c.erreurs[0]).toContain('CP1.SFT999')
    expect(c.erreurs[1]).toContain('CP2 n’est pas dans ses compétences')
    expect(c.erreurs[2]).toContain('cle:notion-qui-n-existe-pas')
  })

  it('taux() gère un total nul', () => {
    expect(taux({ total: 0, couverts: 0 })).toBe(0)
    expect(taux({ total: 4, couverts: 1 })).toBe(0.25)
  })
})
