import Fuse from 'fuse.js'
import { useCollection } from '@/content/useContenu'
import { indexReglementaire } from '@/data'
import { IndexLiens } from '@/engine/liens'
import { resoudreModele } from '@/engine/modele'
import { aleatoire, hacher, melanger } from '@/lib/texte'
import type { Terme } from '@/schemas/glossaire'

export interface Glossaire {
  termes: Terme[]
  parId: Map<string, Terme>
  fuse: Fuse<Terme>
  liens: IndexLiens
}

const cache = new WeakMap<Terme[], Glossaire>()

/** Termes du glossaire, avec l'index de recherche (Fuse) et l'index des liens automatiques. */
export function indexerGlossaire(termes: Terme[]): Glossaire {
  let g = cache.get(termes)
  if (!g) {
    const tries = [...termes].sort((a, b) => a.terme.localeCompare(b.terme, 'fr'))
    g = {
      termes: tries,
      parId: new Map(termes.map((t) => [t.id, t])),
      fuse: new Fuse(tries, {
        keys: [
          { name: 'terme', weight: 3 },
          { name: 'abreviation', weight: 3 },
          { name: 'synonymes', weight: 2 },
          { name: 'anglais.terme', weight: 1.5 },
          { name: 'definitionSimple', weight: 0.4 },
        ],
        ignoreDiacritics: true,
        ignoreLocation: true,
        threshold: 0.34,
        minMatchCharLength: 2,
      }),
      liens: new IndexLiens(termes),
    }
    cache.set(termes, g)
  }
  return g
}

export function useGlossaire(): Glossaire {
  return indexerGlossaire(useCollection('glossaire'))
}

/** Texte d'un terme avec les valeurs réglementaires remplacées. */
export function resoudre(texte: string): string {
  return resoudreModele(texte, indexReglementaire)
}

/** Terme du jour : même terme toute la journée, différent chaque jour. */
export function termeDuJour(termes: readonly Terme[], jour = new Date()): Terme | undefined {
  if (!termes.length) return undefined
  const annee = jour.getFullYear()
  const ordre = melanger(
    [...termes].sort((a, b) => a.id.localeCompare(b.id)),
    aleatoire(hacher(`terme-du-jour:${annee}`)),
  )
  const jourDeLAnnee = Math.round(
    (new Date(annee, jour.getMonth(), jour.getDate()).getTime() - new Date(annee, 0, 1).getTime()) /
      86_400_000,
  )
  return ordre[jourDeLAnnee % ordre.length]
}

/** Texte lu par la synthèse vocale pour un terme. */
export function texteALire(t: Terme): string {
  const abr = t.abreviation ? `, ${t.abreviation.split('').join(' ')}` : ''
  return `${t.terme}${abr}. ${resoudre(t.definitionSimple)}`
}
