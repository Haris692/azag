import { describe, expect, it } from 'vitest'
import {
  FACILITE_MIN,
  ajouterJours,
  composerSession,
  debutDuJour,
  estDue,
  noter,
  nouvelleFacilite,
} from '@/engine/srs'

const MAINTENANT = new Date(2026, 11, 10, 15, 30).getTime()
const init = { id: 'gloss-ecg', type: 'terme' as const }

describe('SM-2', () => {
  it('calcule la facilité selon la formule de SM-2', () => {
    expect(nouvelleFacilite(2.5, 5)).toBeCloseTo(2.6)
    expect(nouvelleFacilite(2.5, 4)).toBeCloseTo(2.5)
    expect(nouvelleFacilite(2.5, 3)).toBeCloseTo(2.36)
    expect(nouvelleFacilite(1.3, 0)).toBe(FACILITE_MIN)
  })

  it('enchaîne les intervalles 1 jour, 6 jours, puis × facilité', () => {
    const c1 = noter(undefined, init, 4, MAINTENANT)
    expect(c1).toMatchObject({ repetitions: 1, intervalleJours: 1 })
    expect(c1.echeance).toBe(ajouterJours(debutDuJour(MAINTENANT), 1))
    const c2 = noter(c1, init, 4, MAINTENANT)
    expect(c2).toMatchObject({ repetitions: 2, intervalleJours: 6 })
    const c3 = noter(c2, init, 4, MAINTENANT)
    expect(c3.intervalleJours).toBe(Math.round(6 * c2.facilite))
  })

  it('repart de zéro après un oubli, sans descendre sous la facilité minimale', () => {
    let c = noter(undefined, init, 5, MAINTENANT)
    c = noter(c, init, 5, MAINTENANT)
    const rate = noter(c, init, 1, MAINTENANT)
    expect(rate).toMatchObject({ repetitions: 0, intervalleJours: 1 })
    expect(rate.facilite).toBeLessThan(c.facilite)
    let pire = rate
    for (let i = 0; i < 10; i++) pire = noter(pire, init, 0, MAINTENANT)
    expect(pire.facilite).toBe(FACILITE_MIN)
  })

  it('rend une carte due le jour de son échéance, dès le matin', () => {
    const c = noter(undefined, init, 4, MAINTENANT)
    expect(estDue(c, MAINTENANT)).toBe(false)
    expect(estDue(c, new Date(2026, 11, 11, 7, 0).getTime())).toBe(true)
  })

  it('compose une session : cartes dues d’abord, puis nouvelles', () => {
    expect(composerSession(['a', 'b'], ['x', 'y', 'z'], 4)).toEqual(['a', 'b', 'x', 'y'])
    expect(composerSession(['a', 'b', 'c'], ['x'], 2)).toEqual(['a', 'b'])
  })
})
