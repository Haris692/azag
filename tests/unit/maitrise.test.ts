import { describe, expect, it } from 'vitest'
import {
  activiteParJour,
  maitriseCompetence,
  maitriseParCritere,
  poidsAnciennete,
  prioriser,
  serieJours,
  statutDepuisScore,
} from '@/engine/maitrise'

const seuils = { atteint: 0.8, partiel: 0.5 }
const J = 86_400_000
const T = new Date(2026, 11, 10, 12, 0).getTime()

describe('maîtrise des critères', () => {
  it('applique les seuils de examen.json', () => {
    expect(statutDepuisScore(0.8, seuils)).toBe('atteint')
    expect(statutDepuisScore(0.79, seuils)).toBe('partiel')
    expect(statutDepuisScore(0.5, seuils)).toBe('partiel')
    expect(statutDepuisScore(0.49, seuils)).toBe('non-atteint')
  })

  it('pondère les résultats par leur ancienneté (demi-vie)', () => {
    expect(poidsAnciennete(T, T)).toBe(1)
    expect(poidsAnciennete(T - 21 * J, T, 21)).toBeCloseTo(0.5)
    const m = maitriseParCritere(
      [
        { id: 'CP1.CR1', score: 0, date: T - 42 * J },
        { id: 'CP1.CR1', score: 1, date: T },
      ],
      seuils,
      T,
      21,
    )
    // poids 0,25 et 1 → 1 / 1,25
    expect(m.get('CP1.CR1')?.score).toBeCloseTo(0.8)
    expect(m.get('CP1.CR1')?.statut).toBe('atteint')
    expect(m.get('CP1.CR1')?.n).toBe(2)
  })

  it('compte un critère jamais travaillé pour 0 dans la compétence', () => {
    const parCritere = maitriseParCritere([{ id: 'CP1.CR1', score: 1, date: T }], seuils, T)
    const c = maitriseCompetence('CP1', ['CP1.CR1', 'CP1.CR2'], parCritere)
    expect(c.score).toBeCloseTo(0.5)
    expect(c.scoreTravailles).toBe(1)
    expect(c.travailles).toBe(1)
  })

  it('priorise les compétences les plus faibles', () => {
    const vide = new Map()
    const a = maitriseCompetence(
      'CP1',
      ['CP1.CR1'],
      maitriseParCritere([{ id: 'CP1.CR1', score: 1, date: T }], seuils, T),
    )
    const b = maitriseCompetence('CP2', ['CP2.CR1'], vide)
    expect(prioriser([a, b], 1).map((c) => c.id)).toEqual(['CP2'])
  })
})

describe('série et activité', () => {
  it('compte les jours consécutifs jusqu’à aujourd’hui ou hier', () => {
    expect(serieJours([T, T - J, T - 2 * J, T - 4 * J], T)).toBe(3)
    expect(serieJours([T - J, T - 2 * J], T)).toBe(2)
    expect(serieJours([T - 3 * J], T)).toBe(0)
    expect(serieJours([], T)).toBe(0)
  })

  it('agrège l’activité par jour', () => {
    const a = activiteParJour([T, T, T - J], T, 3)
    expect(a.map((x) => x.n)).toEqual([0, 1, 2])
  })
})
