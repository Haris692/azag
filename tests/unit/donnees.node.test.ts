// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { chargerTout } from '../../scripts/lib/charger'
import { verifierReferences } from '../../scripts/lib/verifications'

const ch = chargerTout()

describe('données de référence', () => {
  it('se chargent sans erreur et sans référence cassée', () => {
    expect(ch.erreurs).toEqual([])
    expect(verifierReferences(ch)).toEqual([])
  })

  it('le référentiel compte 7 compétences professionnelles et 3 transversales', () => {
    const types = ch.referentiel.competences.map((c) => `${c.id}:${c.type}`)
    expect(types).toEqual([
      'CP1:professionnelle',
      'CP2:professionnelle',
      'CP3:professionnelle',
      'CP4:professionnelle',
      'CP5:professionnelle',
      'CP6:professionnelle',
      'CP7:professionnelle',
      'CT1:transversale',
      'CT2:transversale',
      'CT3:transversale',
    ])
    expect(ch.referentiel.activites.map((a) => [a.id, a.ccp, a.competences])).toEqual([
      ['AT1', 'CCP1', ['CP1', 'CP2', 'CP3', 'CP4']],
      ['AT2', 'CCP2', ['CP5', 'CP6', 'CP7']],
    ])
  })

  it('chaque CP a des critères, des savoir-faire et des savoirs ; les CT n’ont que des critères (format du REAC)', () => {
    for (const c of ch.referentiel.competences) {
      expect(c.criteres.length, c.id).toBeGreaterThan(0)
      const sf = c.sfTechniques.length + c.sfOrganisationnels.length + c.sfRelationnels.length
      if (c.type === 'professionnelle') {
        expect(sf, c.id).toBeGreaterThan(0)
        expect(c.savoirs.length, c.id).toBeGreaterThan(0)
      } else {
        expect(sf + c.savoirs.length, c.id).toBe(0)
      }
    }
  })

  it('les durées d’épreuve correspondent au RE v09', () => {
    const durees = Object.fromEntries(ch.examen.formats.map((f) => [f.id, f.dureeTotaleMin]))
    expect(durees).toEqual({ 'session-titre': 260, ccp1: 125, ccp2: 105, 'entretien-final': 15 })
    const oral = ch.examen.formats
      .find((f) => f.id === 'session-titre')
      ?.epreuves.find((e) => e.type === 'oral')
    expect(oral?.sousParties.map((s) => s.dureeMin)).toEqual([15, 10, 5, 15])
  })

  it('chaque valeur réglementaire cite une source https et une date de vérification', () => {
    for (const v of ch.reglementaire.valeurs) {
      expect(v.source.url, v.id).toMatch(/^https:\/\//)
      expect(v.verifieLe, v.id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('les structures sont fictives et complètes', () => {
    expect(ch.structures.structures.map((s) => s.id)).toEqual([
      'msp-tilleuls',
      'ch-quatre-vents',
      'imagerie-rhone-horizon',
    ])
    for (const s of ch.structures.structures) {
      expect(s.praticiens.length, s.id).toBeGreaterThan(0)
      expect(s.typesRdv.length, s.id).toBeGreaterThan(0)
    }
  })
})
