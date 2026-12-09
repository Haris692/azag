import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db'

/** Paramètres stockés dans IndexedDB (table « parametres »), inclus dans l'export. */
export const PARAMETRES = {
  dateExamen: 'dateExamen',
  objectifQuotidien: 'objectifQuotidien',
} as const

export function useParametre<T>(cle: string, defaut: T): T {
  return (
    useLiveQuery(async () => {
      const p = await db.parametres.get(cle)
      return p === undefined ? defaut : (p.valeur as T)
    }, [cle]) ?? defaut
  )
}

export async function ecrireParametre(cle: string, valeur: unknown) {
  if (valeur === undefined || valeur === null || valeur === '') await db.parametres.delete(cle)
  else await db.parametres.put({ cle, valeur })
}

/** Préférences gardées dans localStorage (lues avant le premier rendu), exportées aussi. */
export const PREFIXE_PREFERENCES = 'sama.'

export function lirePreferences(): Record<string, string> {
  const out: Record<string, string> = {}
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k?.startsWith(PREFIXE_PREFERENCES)) out[k] = localStorage.getItem(k) ?? ''
    }
  } catch {
    /* stockage indisponible */
  }
  return out
}

export function ecrirePreferences(prefs: Record<string, string>) {
  try {
    for (const [k, v] of Object.entries(prefs))
      if (k.startsWith(PREFIXE_PREFERENCES)) localStorage.setItem(k, v)
  } catch {
    /* stockage indisponible */
  }
}
