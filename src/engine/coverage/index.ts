import type { CompetenceId } from '@/schemas/common'
import type { Competence, Referentiel } from '@/schemas/referentiel'

/** Ce qu'il faut savoir d'un élément de contenu pour calculer la couverture. */
export interface ItemCouvrant {
  id: string
  collection: string
  competences: readonly CompetenceId[]
  couvre: readonly string[]
  criteres?: readonly string[]
}

export const RUBRIQUES = ['criteres', 'sfTechniques', 'sfOrganisationnels', 'sfRelationnels', 'savoirs'] as const
export type Rubrique = (typeof RUBRIQUES)[number]

export const LIBELLES_RUBRIQUES: Record<Rubrique, string> = {
  criteres: 'Critères de performance',
  sfTechniques: 'Savoir-faire techniques',
  sfOrganisationnels: 'Savoir-faire organisationnels',
  sfRelationnels: 'Savoir-faire relationnels',
  savoirs: 'Savoirs',
}

export interface Compte {
  total: number
  couverts: number
}

export interface CouvertureCompetence {
  id: CompetenceId
  intitule: string
  rubriques: Record<Rubrique, Compte>
  total: Compte
  manquants: { id: string; libelle: string; rubrique: Rubrique }[]
}

export interface Couverture {
  /** Pour chaque élément du référentiel : identifiants des contenus qui le couvrent. */
  parElement: Map<string, string[]>
  competences: CouvertureCompetence[]
  global: Compte
  /** Références « couvre » ou « criteres » qui ne correspondent à rien dans le référentiel. */
  erreurs: string[]
}

function elementsDe(c: Competence, r: Rubrique) {
  return c[r]
}

export function calculerCouverture(ref: Referentiel, items: readonly ItemCouvrant[]): Couverture {
  const parElement = new Map<string, string[]>()
  const parCle = new Map<string, Map<CompetenceId, string[]>>()
  for (const c of ref.competences) {
    for (const r of RUBRIQUES) {
      for (const el of elementsDe(c, r)) {
        parElement.set(el.id, [])
        if ('cle' in el) {
          const m = parCle.get(el.cle) ?? new Map<CompetenceId, string[]>()
          m.set(c.id, [...(m.get(c.id) ?? []), el.id])
          parCle.set(el.cle, m)
        }
      }
    }
  }

  const erreurs: string[] = []
  const ajouter = (elId: string, itemId: string) => {
    const liste = parElement.get(elId)
    if (liste && !liste.includes(itemId)) liste.push(itemId)
  }

  for (const item of items) {
    for (const ref_ of [...item.couvre, ...(item.criteres ?? [])]) {
      if (ref_.startsWith('cle:')) {
        const cle = ref_.slice(4)
        const m = parCle.get(cle)
        let trouve = false
        for (const cp of item.competences) {
          for (const elId of m?.get(cp) ?? []) {
            ajouter(elId, item.id)
            trouve = true
          }
        }
        if (!trouve) {
          erreurs.push(`${item.collection}/${item.id} : « ${ref_} » n’existe dans aucune de ses compétences (${item.competences.join(', ')})`)
        }
      } else if (parElement.has(ref_)) {
        const cp = ref_.split('.')[0] as CompetenceId
        if (!item.competences.includes(cp)) {
          erreurs.push(`${item.collection}/${item.id} : couvre ${ref_} mais ${cp} n’est pas dans ses compétences`)
        }
        ajouter(ref_, item.id)
      } else {
        erreurs.push(`${item.collection}/${item.id} : « ${ref_} » n’existe pas dans le référentiel`)
      }
    }
  }

  const competences: CouvertureCompetence[] = ref.competences.map((c) => {
    const rubriques = {} as Record<Rubrique, Compte>
    const manquants: CouvertureCompetence['manquants'] = []
    let total = 0
    let couverts = 0
    for (const r of RUBRIQUES) {
      const els = elementsDe(c, r)
      const ok = els.filter((el) => (parElement.get(el.id) ?? []).length > 0)
      rubriques[r] = { total: els.length, couverts: ok.length }
      total += els.length
      couverts += ok.length
      for (const el of els) if (!ok.includes(el)) manquants.push({ id: el.id, libelle: el.libelle, rubrique: r })
    }
    return { id: c.id, intitule: c.intitule, rubriques, total: { total, couverts }, manquants }
  })

  const global = competences.reduce(
    (acc, c) => ({ total: acc.total + c.total.total, couverts: acc.couverts + c.total.couverts }),
    { total: 0, couverts: 0 },
  )
  return { parElement, competences, global, erreurs }
}

export function taux(c: Compte): number {
  return c.total === 0 ? 0 : c.couverts / c.total
}
