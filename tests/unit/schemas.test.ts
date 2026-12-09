import { describe, expect, it } from 'vitest'
import { questionSchema } from '@/schemas/questions'
import { termeSchema } from '@/schemas/glossaire'
import { scenarioAccueilSchema } from '@/schemas/scenarios'

const base = {
  competences: ['CP3'],
  niveau: 1,
  explication: 'Explication détaillée de la réponse.',
}

describe('schéma des questions', () => {
  it('accepte chaque type de question bien formé', () => {
    const questions = [
      {
        ...base,
        id: 'q-cu',
        type: 'choix-unique',
        enonce: 'Que signifie AMO ?',
        choix: [
          { id: 'a', texte: 'Assurance maladie obligatoire' },
          { id: 'b', texte: 'Autre' },
        ],
        reponse: 'a',
      },
      {
        ...base,
        id: 'q-cm',
        type: 'choix-multiple',
        enonce: 'Traits stricts de l’INS ?',
        choix: [
          { id: 'a', texte: 'Nom de naissance' },
          { id: 'b', texte: 'Sexe' },
          { id: 'c', texte: 'Adresse' },
        ],
        reponses: ['a', 'b'],
      },
      {
        ...base,
        id: 'q-vf',
        type: 'vrai-faux',
        enonce: 'La C2S est payante pour tous.',
        reponse: false,
      },
      {
        ...base,
        id: 'q-ap',
        type: 'appariement',
        enonce: 'Associe chaque sigle.',
        paires: [
          { gauche: 'ALD', droite: 'Affection de longue durée' },
          { gauche: 'AME', droite: 'Aide médicale de l’État' },
          { gauche: 'AT', droite: 'Accident du travail' },
        ],
      },
      {
        ...base,
        id: 'q-tt',
        type: 'texte-a-trous',
        enonce: 'Complète.',
        texte: 'La [[t1]] est une carte.',
        trous: [{ id: 't1', reponses: ['carte Vitale'] }],
      },
      {
        ...base,
        id: 'q-or',
        type: 'ordre',
        enonce: 'Remets dans l’ordre.',
        elements: ['Accueillir', 'Identifier', 'Orienter'],
      },
      {
        ...base,
        id: 'q-ca',
        type: 'calcul',
        enonce: 'Calcule le reste à charge.',
        variables: { tarif: 30 },
        formule: 'tarif * 0.3',
        unite: 'EUR',
      },
      {
        ...base,
        id: 'q-cn',
        type: 'canal',
        enonce: 'Quel canal ?',
        information: 'Compte rendu à un confrère',
        canauxProposes: ['messagerie-securisee', 'email'],
        reponses: ['messagerie-securisee'],
      },
      {
        ...base,
        id: 'q-mc',
        type: 'mini-cas',
        enonce: 'Lis le cas.',
        contexte: 'Mme Exemple se présente à l’accueil sans sa carte Vitale.',
        questions: [
          {
            id: 's1',
            type: 'vrai-faux',
            enonce: 'On peut refuser de la recevoir.',
            explication: 'Non, on la reçoit.',
            reponse: false,
          },
          {
            id: 's2',
            type: 'vrai-faux',
            enonce: 'Une feuille de soins papier est possible.',
            explication: 'Oui, en mode dégradé.',
            reponse: true,
          },
        ],
      },
    ]
    for (const q of questions) {
      const r = questionSchema.safeParse(q)
      expect(r.success, `${q.id} : ${r.error?.message ?? ''}`).toBe(true)
    }
  })

  it('applique les valeurs par défaut des champs communs', () => {
    const q = questionSchema.parse({
      ...base,
      id: 'q-vf',
      type: 'vrai-faux',
      enonce: 'Affirmation test.',
      reponse: true,
    })
    expect(q).toMatchObject({ couvre: [], tags: [], aVerifier: false, glossaire: [], criteres: [] })
  })

  it('refuse les incohérences', () => {
    const mauvaise = (q: object) => questionSchema.safeParse({ ...base, ...q }).success
    expect(
      mauvaise({
        id: 'x',
        type: 'choix-unique',
        enonce: 'Question ?',
        choix: [
          { id: 'a', texte: 'A' },
          { id: 'b', texte: 'B' },
        ],
        reponse: 'z',
      }),
    ).toBe(false)
    expect(
      mauvaise({
        id: 'x',
        type: 'texte-a-trous',
        enonce: 'Complète.',
        texte: 'Sans trou',
        trous: [{ id: 't1', reponses: ['a'] }],
      }),
    ).toBe(false)
    expect(
      mauvaise({
        id: 'x',
        type: 'canal',
        enonce: 'Canal ?',
        information: 'Info',
        canauxProposes: ['email', 'courrier'],
        reponses: ['dpi'],
      }),
    ).toBe(false)
    expect(
      mauvaise({ id: 'X majuscule', type: 'vrai-faux', enonce: 'Affirmation.', reponse: true }),
    ).toBe(false)
    expect(
      mauvaise({
        id: 'x',
        type: 'vrai-faux',
        enonce: 'Affirmation.',
        reponse: true,
        couvre: ['CP9.SFT1'],
      }),
    ).toBe(false)
    expect(
      mauvaise({
        id: 'x',
        type: 'vrai-faux',
        enonce: 'Affirmation.',
        reponse: true,
        competences: [],
      }),
    ).toBe(false)
  })
})

describe('schéma du glossaire', () => {
  it('accepte un terme complet', () => {
    const r = termeSchema.safeParse({
      id: 'gloss-gastroscopie',
      competences: ['CP6'],
      niveau: 2,
      terme: 'Gastroscopie',
      categorie: 'examens',
      definitionSimple: 'Examen qui permet de regarder l’intérieur de l’estomac.',
      definitionExamen:
        'Endoscopie digestive haute explorant l’œsophage, l’estomac et le duodénum.',
      decomposition: [
        { morceau: 'gastr', sens: 'estomac', nature: 'racine' },
        { morceau: 'o', sens: 'liaison', nature: 'voyelle-de-liaison' },
        { morceau: 'scopie', sens: 'examen visuel', nature: 'suffixe' },
      ],
      exemple: 'Le patient appelle pour préparer sa gastroscopie : il doit être à jeun.',
      anglais: { terme: 'gastroscopy' },
    })
    expect(r.success).toBe(true)
  })
})

describe('schéma des scénarios d’accueil', () => {
  const scenario = {
    id: 'acc-test',
    competences: ['CP1'],
    niveau: 1,
    titre: 'Test',
    canal: 'telephone',
    structureId: 'msp-tilleuls',
    contexte: 'Un patient appelle.',
    dureeMaxSec: 300,
    debut: 'n1',
    noeuds: {
      n1: {
        locuteur: 'patient',
        texte: 'Bonjour',
        choix: [
          {
            texte: 'Bonjour, MSP des Tilleuls',
            suivant: 'n2',
            effets: [{ critere: 'CP1.CR1', delta: 1, commentaire: 'Présentation correcte' }],
          },
        ],
      },
      n2: { locuteur: 'narrateur', texte: 'Fin', fin: true },
    },
  }
  it('accepte un graphe valide', () => {
    expect(scenarioAccueilSchema.safeParse(scenario).success).toBe(true)
  })
  it('refuse un lien vers un nœud absent ou un graphe sans fin', () => {
    const casse = structuredClone(scenario)
    casse.noeuds.n1 = {
      ...casse.noeuds.n1,
      choix: [{ texte: 'Lien cassé', suivant: 'n9', effets: [] }],
    }
    expect(scenarioAccueilSchema.safeParse(casse).success).toBe(false)
    const sansFin = structuredClone(scenario)
    sansFin.noeuds.n2 = { ...sansFin.noeuds.n2, fin: false }
    expect(scenarioAccueilSchema.safeParse(sansFin).success).toBe(false)
  })
})
