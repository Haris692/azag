import { describe, expect, it } from 'vitest'
import { corriger, reponseComplete, reponseVide, texteReponseAttendue } from '@/engine/correction'
import { questionSchema, type Question } from '@/schemas/questions'

const base = {
  competences: ['CP1'],
  niveau: 1,
  enonce: 'Question de test',
  explication: 'Explication de test.',
}
const q = (x: object) => questionSchema.parse({ id: 'q-test', ...base, ...x }) as Question
const reg = new Map([
  ['tarifs.g', { valeur: 30 }],
  ['taux.amo', { valeur: 70 }],
])
const canal = (c: string) => c

describe('correction des questions', () => {
  it('choix unique et vrai-faux', () => {
    const cu = q({
      type: 'choix-unique',
      choix: [
        { id: 'a', texte: 'A' },
        { id: 'b', texte: 'B' },
      ],
      reponse: 'b',
    })
    expect(corriger(cu, { type: 'choix-unique', choix: 'b' }, reg).correct).toBe(true)
    expect(corriger(cu, { type: 'choix-unique', choix: 'a' }, reg).score).toBe(0)
    const vf = q({ type: 'vrai-faux', reponse: false })
    expect(corriger(vf, { type: 'vrai-faux', valeur: false }, reg).correct).toBe(true)
  })

  it('choix multiple : points partiels, pénalité pour une mauvaise case', () => {
    const cm = q({
      type: 'choix-multiple',
      choix: ['a', 'b', 'c', 'd'].map((id) => ({ id, texte: id })),
      reponses: ['a', 'b'],
    })
    expect(corriger(cm, { type: 'choix-multiple', choix: ['a', 'b'] }, reg)).toMatchObject({
      score: 1,
      correct: true,
    })
    expect(corriger(cm, { type: 'choix-multiple', choix: ['a'] }, reg).score).toBe(0.5)
    expect(corriger(cm, { type: 'choix-multiple', choix: ['a', 'c'] }, reg).score).toBe(0)
  })

  it('appariement, ordre et texte à trous : proportion d’éléments justes', () => {
    const ap = q({
      type: 'appariement',
      paires: [
        { gauche: '1', droite: 'un' },
        { gauche: '2', droite: 'deux' },
        { gauche: '3', droite: 'trois' },
      ],
    })
    expect(
      corriger(ap, { type: 'appariement', paires: { '1': 'un', '2': 'trois', '3': 'deux' } }, reg)
        .score,
    ).toBeCloseTo(1 / 3)
    const or = q({ type: 'ordre', elements: ['a', 'b', 'c', 'd'] })
    expect(corriger(or, { type: 'ordre', elements: ['a', 'b', 'd', 'c'] }, reg)).toMatchObject({
      score: 0.5,
      correct: false,
    })
    const tt = q({
      type: 'texte-a-trous',
      texte: 'Il [[v]] à Paris, [[p]].',
      trous: [
        { id: 'v', reponses: ['va'] },
        { id: 'p', reponses: ['à pied'] },
      ],
    })
    const c = corriger(tt, { type: 'texte-a-trous', trous: { v: ' Va ', p: 'a pied' } }, reg)
    expect(c.details).toEqual({ v: true, p: false })
  })

  it('calcul : valeur attendue par la formule, saisie au format français', () => {
    const ca = q({
      type: 'calcul',
      formule: 'reg:tarifs.g * reg:taux.amo / 100 - depassement',
      variables: { depassement: 1 },
      unite: 'EUR',
    })
    const ok = corriger(ca, { type: 'calcul', saisie: '20,00 €' }, reg)
    expect(ok).toMatchObject({ correct: true, attendu: 20 })
    expect(corriger(ca, { type: 'calcul', saisie: '21' }, reg).correct).toBe(false)
    expect(texteReponseAttendue(ca, reg, canal)).toMatch(/20,00/)
  })

  it('canal et mini-cas', () => {
    const cn = q({
      type: 'canal',
      information: 'Compte rendu',
      canauxProposes: ['email', 'messagerie-securisee', 'courrier'],
      reponses: ['messagerie-securisee'],
    })
    expect(corriger(cn, { type: 'canal', canaux: ['messagerie-securisee'] }, reg).correct).toBe(
      true,
    )
    const mc = q({
      type: 'mini-cas',
      contexte: 'Un patient se présente à l’accueil sans rendez-vous.',
      questions: [
        { id: 's1', type: 'vrai-faux', enonce: 'Vrai ?', explication: 'Parce que.', reponse: true },
        {
          id: 's2',
          type: 'vrai-faux',
          enonce: 'Faux ?',
          explication: 'Parce que.',
          reponse: false,
        },
      ],
    })
    const vide = reponseVide(mc)
    expect(reponseComplete(mc, vide)).toBe(false)
    const r = {
      type: 'mini-cas' as const,
      reponses: {
        s1: { type: 'vrai-faux' as const, valeur: true },
        s2: { type: 'vrai-faux' as const, valeur: true },
      },
    }
    expect(reponseComplete(mc, r)).toBe(true)
    expect(corriger(mc, r, reg)).toMatchObject({
      score: 0.5,
      correct: false,
      details: { s1: true, s2: false },
    })
  })
})
