import { describe, expect, it } from 'vitest'
import {
  ErreurFinance,
  REG,
  calculerPriseEnCharge,
  forfaitJournalier,
  renduMonnaie,
  type IndexReg,
} from '@/engine/finance'
import { indexReglementaire } from '@/data'

/** Valeurs fictives : on teste la logique, pas les montants en vigueur. */
const reg: IndexReg = new Map([
  [REG.tauxParcours, { valeur: 70, unite: 'pourcentage' }],
  [REG.tauxHorsParcours, { valeur: 30, unite: 'pourcentage' }],
  [REG.tauxAld, { valeur: 100, unite: 'pourcentage' }],
  [REG.tauxAlsaceMoselle, { valeur: 90, unite: 'pourcentage' }],
  [REG.participationForfaitaire, { valeur: 2, unite: 'EUR' }],
  [REG.forfaitJournalier, { valeur: 20, unite: 'EUR' }],
])
const consultation = { tarifPratique: 30, baseRemboursement: 30 }

describe('prise en charge d’une consultation', () => {
  it('dans le parcours, sans complémentaire', () => {
    const r = calculerPriseEnCharge(reg, consultation)
    expect(r).toMatchObject({
      partAmoBrute: 21,
      participationForfaitaire: 2,
      partAmo: 19,
      ticketModerateur: 9,
    })
    expect(r.resteACharge).toBe(11)
  })

  it('dans le parcours, avec complémentaire : reste la participation forfaitaire', () => {
    const r = calculerPriseEnCharge(reg, consultation, { complementaire: {} })
    expect(r.partComplementaire).toBe(9)
    expect(r.resteACharge).toBe(2)
  })

  it('hors parcours : la majoration n’est pas prise en charge par la complémentaire', () => {
    const r = calculerPriseEnCharge(reg, consultation, {
      parcoursDeSoins: false,
      complementaire: {},
    })
    expect(r.partAmoBrute).toBe(9)
    expect(r.majorationHorsParcours).toBe(12)
    expect(r.partComplementaire).toBe(9)
    expect(r.resteACharge).toBe(14)
  })

  it('ALD : prise en charge intégrale de la base, participation forfaitaire due', () => {
    const r = calculerPriseEnCharge(reg, consultation, { aldEnRapport: true })
    expect(r.partAmo).toBe(28)
    expect(r.resteACharge).toBe(2)
  })

  it('exonère de participation forfaitaire les mineurs, la C2S et l’AME', () => {
    for (const s of [{ mineur: true }, { c2s: true }, { ame: true }, { grossesseExoneree: true }]) {
      const r = calculerPriseEnCharge(reg, consultation, { ...s, complementaire: {} })
      expect(r.participationForfaitaire).toBe(0)
      expect(r.resteACharge).toBe(0)
      expect(r.exonerations).toHaveLength(1)
    }
  })

  it('dépassement d’honoraires : couvert dans la limite du contrat', () => {
    const acte = { tarifPratique: 50, baseRemboursement: 23 }
    const sans = calculerPriseEnCharge(reg, acte, { complementaire: {} })
    expect(sans.depassement).toBe(27)
    expect(sans.resteACharge).toBe(29)
    const avec = calculerPriseEnCharge(reg, acte, { complementaire: { plafondPourcentBR: 200 } })
    // dépassement couvert jusqu'à 100 % de la base (23 €) : reste 4 € + participation
    expect(avec.partComplementaire).toBe(6.9 + 23)
    expect(avec.resteACharge).toBe(6)
  })

  it('Alsace-Moselle : taux du régime local', () => {
    expect(calculerPriseEnCharge(reg, consultation, { alsaceMoselle: true }).partAmoBrute).toBe(27)
  })

  it('refuse une valeur réglementaire absente', () => {
    expect(() => calculerPriseEnCharge(new Map(), consultation)).toThrow(ErreurFinance)
  })

  it('fonctionne avec les vraies données de reglementaire.json', () => {
    const r = calculerPriseEnCharge(indexReglementaire, consultation)
    expect(r.partAmo + r.resteACharge).toBeCloseTo(30)
  })
})

describe('autres calculs', () => {
  it('forfait journalier : chaque jour, jour de sortie compris', () => {
    expect(forfaitJournalier(reg, 3)).toBe(60)
    expect(forfaitJournalier(reg, 3, true)).toBe(0)
  })
  it('rendu de monnaie', () => {
    expect(renduMonnaie(11, 20)).toBe(9)
    expect(renduMonnaie(11.5, 10)).toBeNull()
  })
})
