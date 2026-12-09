/**
 * Chargement et validation de toutes les données côté Node (scripts de build et rapports).
 * Le navigateur charge les mêmes fichiers via Vite (import.meta.glob) ; les schémas sont partagés.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import type { z } from 'zod'
import { COLLECTIONS, type CollectionId } from '../../src/content/collections'
import { examenSchema } from '../../src/schemas/examen'
import { patientSchema } from '../../src/schemas/patients'
import { referentielSchema } from '../../src/schemas/referentiel'
import { reglementaireSchema } from '../../src/schemas/reglementaire'
import { structuresSchema } from '../../src/schemas/structures'

export const ROOT = resolve(import.meta.dirname, '../..')
const SRC = join(ROOT, 'src')

export interface ElementCharge<T = unknown> {
  collection: CollectionId
  fichier: string
  index: number
  data: T
}

export interface Chargement {
  referentiel: z.infer<typeof referentielSchema>
  reglementaire: z.infer<typeof reglementaireSchema>
  examen: z.infer<typeof examenSchema>
  structures: z.infer<typeof structuresSchema>
  patients: z.infer<typeof patientSchema>[]
  contenu: { [C in CollectionId]: ElementCharge<z.infer<(typeof COLLECTIONS)[C]['schema']>>[] }
  erreurs: string[]
}

function formaterErreur(fichier: string, err: z.ZodError, prefixe = ''): string[] {
  return err.issues.map(
    (i) => `${fichier}${prefixe}${i.path.length ? ' › ' + i.path.join('.') : ''} : ${i.message}`,
  )
}

function lireJson(chemin: string, erreurs: string[]): unknown {
  try {
    return JSON.parse(readFileSync(chemin, 'utf8'))
  } catch (e) {
    erreurs.push(`${relative(ROOT, chemin)} : JSON invalide (${(e as Error).message})`)
    return undefined
  }
}

function chargerDonnee<S extends z.ZodType>(nom: string, schema: S, erreurs: string[]): z.infer<S> {
  const chemin = join(SRC, 'data', nom)
  const brut = lireJson(chemin, erreurs)
  const res = schema.safeParse(brut)
  if (!res.success) {
    erreurs.push(...formaterErreur(relative(ROOT, chemin), res.error))
    throw new Error(`Données invalides : ${nom}\n${erreurs.join('\n')}`)
  }
  return res.data
}

export function fichiersJson(dossier: string): string[] {
  const abs = join(SRC, 'content', dossier)
  if (!existsSync(abs)) return []
  return readdirSync(abs)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => join(abs, f))
}

export function chargerTout(): Chargement {
  const erreurs: string[] = []
  const referentiel = chargerDonnee('referentiel.json', referentielSchema, erreurs)
  const reglementaire = chargerDonnee('reglementaire.json', reglementaireSchema, erreurs)
  const examen = chargerDonnee('examen.json', examenSchema, erreurs)
  const structures = chargerDonnee('structures.json', structuresSchema, erreurs)

  const patients: z.infer<typeof patientSchema>[] = []
  for (const f of fichiersJson('patients')) {
    const brut = lireJson(f, erreurs)
    if (!Array.isArray(brut)) {
      if (brut !== undefined)
        erreurs.push(`${relative(ROOT, f)} : le fichier doit contenir un tableau`)
      continue
    }
    brut.forEach((p, i) => {
      const r = patientSchema.safeParse(p)
      if (r.success) patients.push(r.data)
      else erreurs.push(...formaterErreur(relative(ROOT, f), r.error, ` [${i}]`))
    })
  }

  const contenu = {} as Chargement['contenu']
  for (const id of Object.keys(COLLECTIONS) as CollectionId[]) {
    const { dossier, schema } = COLLECTIONS[id]
    const liste: ElementCharge[] = []
    for (const f of fichiersJson(dossier)) {
      const brut = lireJson(f, erreurs)
      if (!Array.isArray(brut)) {
        if (brut !== undefined)
          erreurs.push(`${relative(ROOT, f)} : le fichier doit contenir un tableau`)
        continue
      }
      brut.forEach((el, index) => {
        const r = (schema as z.ZodType).safeParse(el)
        const ident = typeof el === 'object' && el && 'id' in el ? ` (${String(el.id)})` : ''
        if (r.success)
          liste.push({ collection: id, fichier: relative(ROOT, f), index, data: r.data })
        else erreurs.push(...formaterErreur(relative(ROOT, f), r.error, ` [${index}]${ident}`))
      })
    }
    ;(contenu as Record<string, ElementCharge[]>)[id] = liste
  }
  return { referentiel, reglementaire, examen, structures, patients, contenu, erreurs }
}
