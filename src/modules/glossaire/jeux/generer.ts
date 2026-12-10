/**
 * Génération des manches des mini-jeux du glossaire (pure, testable).
 */
import { melanger, normaliser } from '@/lib/texte'
import type { Terme } from '@/schemas/glossaire'

export const JEUX = {
  decomposer: {
    titre: 'Décompose le mot',
    description: 'Retrouve le sens de chaque morceau d’un mot médical (préfixe, racine, suffixe).',
  },
  construire: {
    titre: 'Construis le mot',
    description:
      'Assemble les morceaux dans l’ordre pour former le mot qui correspond au sens donné.',
  },
  abreviations: {
    titre: 'Sigles et abréviations',
    description: 'Du sigle à sa signification, et inversement.',
  },
  definition: {
    titre: 'Quel est ce terme ?',
    description: 'Lis la définition et retrouve le terme parmi quatre propositions.',
  },
  anglais: {
    titre: 'Français ↔ anglais',
    description: 'Le vocabulaire de l’accueil et du soin dans les deux langues.',
  },
} as const
export type JeuId = keyof typeof JEUX

export const TOURS_PAR_PARTIE = 10

export interface MancheChoix {
  termeId: string
  consigne: string
  /** Texte principal (mot, sigle, définition…). */
  enonce: string
  langueEnonce?: 'en'
  choix: string[]
  bonne: string
  explication: string
}

export interface MancheConstruire {
  termeId: string
  sens: string
  indices: string[]
  /** Morceaux attendus, dans l'ordre. */
  attendu: string[]
  /** Réserve mélangée (morceaux attendus + leurres). */
  reserve: string[]
  mot: string
}

const morceauxSignifiants = (t: Terme) =>
  t.decomposition.filter((d) => d.nature !== 'voyelle-de-liaison')

export function eligibles(jeu: JeuId, termes: readonly Terme[]): Terme[] {
  switch (jeu) {
    case 'decomposer':
      return termes.filter(
        (t) => t.categorie !== 'terminologie' && morceauxSignifiants(t).length >= 2,
      )
    case 'construire':
      return termes.filter((t) => t.categorie !== 'terminologie' && t.decomposition.length >= 2)
    case 'abreviations':
      // un sigle contient au moins une lettre : « 15 » (numéro du SAMU) n'est pas un sigle
      return termes.filter((t) => t.abreviation && /[A-Za-z]/.test(t.abreviation))
    case 'definition':
      return termes.filter((t) => t.categorie !== 'english')
    case 'anglais':
      return termes.filter((t) => t.anglais)
  }
}

/** Ajoute des leurres distincts (après normalisation) de la bonne réponse et entre eux. */
function avecLeurres(bonne: string, candidats: readonly string[], n: number, hasard: () => number) {
  const vus = new Set([normaliser(bonne)])
  const leurres: string[] = []
  for (const c of melanger(candidats, hasard)) {
    const k = normaliser(c)
    if (!k || vus.has(k)) continue
    vus.add(k)
    leurres.push(c)
    if (leurres.length === n) break
  }
  return melanger([bonne, ...leurres], hasard)
}

/** Masque le terme dans sa définition (« … »). */
export function masquer(texte: string, t: Terme): string {
  let out = texte
  for (const forme of [t.terme, t.abreviation, ...t.synonymes].filter((f): f is string =>
    Boolean(f),
  )) {
    if (forme.length < 3) continue
    const re = new RegExp(forme.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')
    out = out.replace(re, '…')
  }
  return out
}

export function genererChoix(
  jeu: Exclude<JeuId, 'construire'>,
  termes: readonly Terme[],
  hasard: () => number,
  resoudre: (s: string) => string = (s) => s,
): MancheChoix[] {
  const pool = eligibles(jeu, termes)
  const tires = melanger(pool, hasard).slice(0, TOURS_PAR_PARTIE)
  return tires.map((t, i): MancheChoix => {
    switch (jeu) {
      case 'decomposer': {
        const ms = morceauxSignifiants(t)
        const m = ms[Math.floor(hasard() * ms.length)] ?? ms[0]
        const tous = pool.flatMap((x) =>
          x.decomposition.filter((d) => d.morceau !== m?.morceau).map((d) => d.sens),
        )
        return {
          termeId: t.id,
          consigne: `Dans « ${t.terme} » (${t.decomposition.map((d) => d.morceau).join(' / ')}), que signifie :`,
          enonce: m?.morceau ?? '',
          choix: avecLeurres(m?.sens ?? '', tous, 3, hasard),
          bonne: m?.sens ?? '',
          explication: t.decomposition.map((d) => `${d.morceau} = ${d.sens}`).join(' ; '),
        }
      }
      case 'abreviations': {
        const versSens = i % 2 === 0
        const abr = t.abreviation ?? ''
        return versSens
          ? {
              termeId: t.id,
              consigne: 'Que signifie ce sigle ?',
              enonce: abr,
              choix: avecLeurres(
                t.terme,
                pool.map((x) => x.terme),
                3,
                hasard,
              ),
              bonne: t.terme,
              explication: resoudre(t.definitionSimple),
            }
          : {
              termeId: t.id,
              consigne: 'Quel est le sigle de :',
              enonce: t.terme,
              choix: avecLeurres(
                abr,
                pool.map((x) => x.abreviation ?? ''),
                3,
                hasard,
              ),
              bonne: abr,
              explication: resoudre(t.definitionSimple),
            }
      }
      case 'definition': {
        const memeCategorie = pool.filter((x) => x.categorie === t.categorie && x.id !== t.id)
        const candidats = memeCategorie.length >= 3 ? memeCategorie : pool
        return {
          termeId: t.id,
          consigne: 'Quel terme correspond à cette définition ?',
          enonce: masquer(resoudre(t.definitionExamen), t),
          choix: avecLeurres(
            t.terme,
            candidats.map((x) => x.terme),
            3,
            hasard,
          ),
          bonne: t.terme,
          explication: resoudre(t.definitionSimple),
        }
      }
      case 'anglais': {
        const versAnglais = i % 2 === 0
        const en = t.anglais?.terme ?? ''
        return versAnglais
          ? {
              termeId: t.id,
              consigne: 'Comment dit-on en anglais :',
              enonce: t.terme,
              choix: avecLeurres(
                en,
                pool.map((x) => x.anglais?.terme ?? ''),
                3,
                hasard,
              ),
              bonne: en,
              explication: t.anglais?.exemple ?? resoudre(t.definitionSimple),
            }
          : {
              termeId: t.id,
              consigne: 'Que veut dire en français :',
              enonce: en,
              langueEnonce: 'en',
              choix: avecLeurres(
                t.terme,
                pool.map((x) => x.terme),
                3,
                hasard,
              ),
              bonne: t.terme,
              explication: resoudre(t.definitionSimple),
            }
      }
    }
  })
}

export function genererConstruire(
  termes: readonly Terme[],
  hasard: () => number,
  resoudre: (s: string) => string = (s) => s,
): MancheConstruire[] {
  const pool = eligibles('construire', termes)
  const leurres = [...new Set(pool.flatMap((t) => t.decomposition.map((d) => d.morceau)))]
  return melanger(pool, hasard)
    .slice(0, TOURS_PAR_PARTIE)
    .map((t) => {
      const attendu = t.decomposition.map((d) => d.morceau)
      const extra = melanger(
        leurres.filter((m) => !attendu.includes(m)),
        hasard,
      ).slice(0, 3)
      return {
        termeId: t.id,
        sens: masquer(resoudre(t.definitionSimple), t),
        indices: t.decomposition
          .filter((d) => d.nature !== 'voyelle-de-liaison')
          .map((d) => d.sens),
        attendu,
        reserve: melanger([...attendu, ...extra], hasard),
        mot: t.terme,
      }
    })
}
