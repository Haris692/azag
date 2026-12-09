import { describe, expect, it } from 'vitest'
import { duree, joursAvant, pourcentage } from '@/lib/format'

describe('format', () => {
  it('durées d’épreuve', () => {
    expect(duree(45)).toBe('45 min')
    expect(duree(60)).toBe('1 h')
    expect(duree(125)).toBe('2 h 05')
    expect(duree(260)).toBe('4 h 20')
  })
  it('compte à rebours en jours calendaires', () => {
    const maintenant = new Date(2026, 11, 9, 23, 30)
    expect(joursAvant('2026-12-09', maintenant)).toBe(0)
    expect(joursAvant('2026-12-10', maintenant)).toBe(1)
    expect(joursAvant('2027-01-08', maintenant)).toBe(30)
    expect(joursAvant('2026-12-01', maintenant)).toBe(-8)
  })
  it('pourcentage arrondi', () => {
    expect(pourcentage(0.256)).toBe('26 %')
  })
})
