import { describe, expect, it } from 'vitest'
import { ErreurFormule, evaluer, lireNombre, reponseCorrecte } from '@/engine/formule'
import { MOTIF_CHIFFRE_EN_DUR, resoudreModele, variablesCitees } from '@/engine/modele'
import type { ValeurReglementaire } from '@/schemas/reglementaire'

const valeur = (
  id: string,
  v: number,
  unite: ValeurReglementaire['unite'],
): [string, ValeurReglementaire] => [
  id,
  {
    id,
    categorie: 'autre',
    libelle: id,
    valeur: v,
    unite,
    source: { libelle: 'test', url: 'https://example.org' },
    verifieLe: '2026-01-01',
    aVerifier: false,
  },
]
const reg = new Map([
  valeur('tarifs.g', 30, 'EUR'),
  valeur('taux-amo', 70, 'pourcentage'),
  valeur('pf', 2, 'EUR'),
])

describe('formules de calcul', () => {
  it('respecte les priorités, parenthèses et le moins unaire', () => {
    const ctx = { variables: { a: 10, b: 4 }, reg }
    expect(evaluer('a + b * 2', ctx)).toBe(18)
    expect(evaluer('(a + b) * 2', ctx)).toBe(28)
    expect(evaluer('-a + 3', ctx)).toBe(-7)
    expect(evaluer('a / b', ctx)).toBe(2.5)
    expect(evaluer('.5 + 1.25', ctx)).toBe(1.75)
  })

  it('lit les valeurs réglementaires et les fonctions', () => {
    const ctx = { variables: {}, reg }
    expect(evaluer('reg:tarifs.g * reg:taux-amo / 100 - reg:pf', ctx)).toBe(19)
    expect(evaluer('min(reg:tarifs.g, 25, 40)', ctx)).toBe(25)
    expect(evaluer('max(1, 2)', ctx)).toBe(2)
    expect(evaluer('arrondi(10 / 3)', ctx)).toBe(3.33)
    expect(evaluer('arrondi(2.675, 2)', ctx)).toBe(2.68)
    expect(evaluer('arrondi(7.5, 0)', ctx)).toBe(8)
  })

  it('signale les erreurs de formule', () => {
    const ctx = { variables: { a: 1 }, reg }
    expect(() => evaluer('reg:inconnu + 1', ctx)).toThrow(ErreurFormule)
    expect(() => evaluer('b + 1', ctx)).toThrow(/Variable inconnue/)
    expect(() => evaluer('a +', ctx)).toThrow(/incomplète/)
    expect(() => evaluer('(a + 1', ctx)).toThrow(/Parenthèse/)
    expect(() => evaluer('a / 0', ctx)).toThrow(/zéro/)
    expect(() => evaluer('racine(4)', ctx)).toThrow(/Fonction inconnue/)
    expect(() => evaluer('a ; 2', ctx)).toThrow(/inattendu/)
    expect(() => evaluer('a 2', ctx)).toThrow(/en trop/)
  })

  it('compare et lit les réponses saisies', () => {
    expect(reponseCorrecte(19.005, 19)).toBe(true)
    expect(reponseCorrecte(19.1, 19)).toBe(false)
    expect(lireNombre('12,50 €')).toBe(12.5)
    expect(lireNombre(' 1 234,5 ')).toBe(1234.5)
    expect(lireNombre('70 %')).toBe(70)
    expect(lireNombre('douze')).toBeNull()
  })
})

describe('modèles de texte', () => {
  it('remplace {{reg:…}} et {{var:…}}', () => {
    const t = resoudreModele(
      'Tarif {{reg:tarifs.g}}, payé {{var:paye}} €, taux {{reg:taux-amo}}, {{var:absente}}',
      reg,
      { paye: 12.5 },
    )
    expect(t).toBe('Tarif 30 €, payé 12,5 €, taux 70 %, {{var:absente}}')
    expect(variablesCitees('{{var:a}} et {{reg:x}} et {{var:b}}')).toEqual(['a', 'b'])
  })

  it('repère les montants et pourcentages écrits en dur', () => {
    for (const t of ['Il paie 2 €.', '70 %', '25,50 euros', '1 500 €', '100%'])
      expect(MOTIF_CHIFFRE_EN_DUR.test(t), t).toBe(true)
    for (const t of [
      'CP3',
      'Le patient a 45 ans',
      'F165',
      'tarif {{reg:tarifs.g}}',
      'soit {{var:x}} €',
    ]) {
      expect(MOTIF_CHIFFRE_EN_DUR.test(t.replace(/\{\{(reg|var):[a-zA-Z0-9.-]+\}\}/g, '')), t).toBe(
        false,
      )
    }
  })
})
