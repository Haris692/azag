import { describe, expect, it } from 'vitest'
import { IndexLiens } from '@/engine/liens'
import { aleatoire } from '@/lib/texte'
import {
  eligibles,
  genererChoix,
  genererConstruire,
  masquer,
} from '@/modules/glossaire/jeux/generer'
import { termeSchema, type Terme } from '@/schemas/glossaire'

const terme = (x: Partial<Terme> & { id: string; terme: string }): Terme =>
  termeSchema.parse({
    categorie: 'examens',
    competences: ['CP1'],
    niveau: 1,
    definitionSimple: `Définition simple de ${x.terme}.`,
    definitionExamen: `Définition pour l’examen de ${x.terme}.`,
    exemple: `Exemple d’usage de ${x.terme}.`,
    ...x,
  })

const termes = [
  terme({
    id: 'gloss-hta',
    terme: 'Hypertension artérielle',
    abreviation: 'HTA',
    anglais: { terme: 'high blood pressure' },
  }),
  terme({
    id: 'gloss-ame',
    terme: 'Aide médicale de l’État',
    abreviation: 'AME',
    anglais: { terme: 'state medical aid' },
  }),
  terme({
    id: 'gloss-ecg',
    terme: 'Électrocardiogramme',
    abreviation: 'ECG',
    anglais: { terme: 'electrocardiogram' },
  }),
  terme({
    id: 'gloss-irm',
    terme: 'Imagerie par résonance magnétique',
    abreviation: 'IRM',
    anglais: { terme: 'MRI scan' },
  }),
  terme({
    id: 'gloss-gastroscopie',
    terme: 'Gastroscopie',
    decomposition: [
      { morceau: 'gastr', sens: 'estomac', nature: 'racine' },
      { morceau: 'o', sens: 'voyelle de liaison', nature: 'voyelle-de-liaison' },
      { morceau: 'scopie', sens: 'examen visuel', nature: 'suffixe' },
    ],
  }),
  terme({
    id: 'gloss-cardiologie',
    terme: 'Cardiologie',
    decomposition: [
      { morceau: 'cardi', sens: 'cœur', nature: 'racine' },
      { morceau: 'o', sens: 'voyelle de liaison', nature: 'voyelle-de-liaison' },
      { morceau: 'logie', sens: 'étude', nature: 'suffixe' },
    ],
  }),
  terme({ id: 'gloss-suffixe-ite', terme: '-ite', categorie: 'terminologie' }),
]

describe('liens automatiques vers le glossaire', () => {
  const index = new IndexLiens(termes)
  it('repère les termes sans tenir compte des accents ni de la casse', () => {
    expect(index.trouver('Un electrocardiogramme est prévu.')).toEqual(['gloss-ecg'])
  })
  it('repère les sigles en majuscules seulement, en mots entiers', () => {
    expect(index.trouver('Patient suivi pour une HTA.')).toEqual(['gloss-hta'])
    expect(index.trouver('Une âme charitable.')).toEqual([])
    expect(index.trouver('Bénéficiaire de l’AME.')).toEqual(['gloss-ame'])
    expect(index.trouver('ECGX')).toEqual([])
  })
  it('ignore les éléments de terminologie et respecte les exclusions', () => {
    expect(index.trouver('Une otite -ite')).toEqual([])
    expect(index.trouver('IRM et ECG', 8, ['gloss-ecg'])).toEqual(['gloss-irm'])
  })
})

describe('mini-jeux du glossaire', () => {
  it('sélectionne les termes éligibles à chaque jeu', () => {
    expect(eligibles('decomposer', termes).map((t) => t.id)).toEqual([
      'gloss-gastroscopie',
      'gloss-cardiologie',
    ])
    expect(eligibles('abreviations', termes)).toHaveLength(4)
    expect(eligibles('anglais', termes)).toHaveLength(4)
  })
  it('génère des manches à 4 choix distincts contenant la bonne réponse', () => {
    for (const jeu of ['abreviations', 'definition', 'anglais'] as const) {
      const manches = genererChoix(jeu, termes, aleatoire(42))
      expect(manches.length).toBeGreaterThan(0)
      for (const m of manches) {
        expect(m.choix).toContain(m.bonne)
        expect(new Set(m.choix).size).toBe(m.choix.length)
      }
    }
  })
  it('« construis le mot » : la réserve contient les morceaux attendus, et la définition masque le mot', () => {
    const [m] = genererConstruire(termes, aleatoire(1))
    expect(m).toBeDefined()
    for (const morceau of m?.attendu ?? []) expect(m?.reserve).toContain(morceau)
    expect(masquer('La gastroscopie explore l’estomac.', termes[4] as Terme)).toBe(
      'La … explore l’estomac.',
    )
  })
})
