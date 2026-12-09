import { SCHEMA_VERSION, sauvegardeSchema, type Sauvegarde } from '@/schemas/sauvegarde'
import { TABLES_DONNEES, type BaseSama } from './index'

export async function blobVersBase64(blob: Blob): Promise<string> {
  const octets = new Uint8Array(await blob.arrayBuffer())
  let binaire = ''
  const pas = 0x8000
  for (let i = 0; i < octets.length; i += pas)
    binaire += String.fromCharCode(...octets.subarray(i, i + pas))
  return btoa(binaire)
}

export function base64VersBlob(base64: string, mime: string): Blob {
  const binaire = atob(base64)
  const octets = new Uint8Array(binaire.length)
  for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i)
  return new Blob([octets], { type: mime })
}

/** Exporte toute la progression locale dans un objet JSON. */
export async function exporterProgression(
  base: BaseSama,
  options: { inclureAudio: boolean; preferences?: Record<string, string>; maintenant?: Date } = {
    inclureAudio: false,
  },
): Promise<Sauvegarde> {
  const tables = Object.fromEntries(
    await Promise.all(TABLES_DONNEES.map(async (t) => [t, await base.table(t).toArray()] as const)),
  ) as Sauvegarde['tables']
  const audio: Sauvegarde['audio'] = []
  if (options.inclureAudio) {
    for (const { blob, ...meta } of await base.audio.toArray()) {
      audio.push({ ...meta, base64: await blobVersBase64(blob) })
    }
  }
  return {
    application: 'sama-trainer',
    schemaVersion: SCHEMA_VERSION,
    exporteLe: (options.maintenant ?? new Date()).toISOString(),
    preferences: options.preferences ?? {},
    tables,
    audio,
  }
}

export interface ResultatImport {
  lignes: number
  audio: number
  preferences: Record<string, string>
}

/**
 * Importe une sauvegarde. « remplacer » efface d'abord la progression actuelle ;
 * « fusionner » ajoute et met à jour (à identifiant égal, la sauvegarde l'emporte).
 * Lève une erreur lisible si le fichier n'est pas une sauvegarde SAMA Trainer valide.
 */
export async function importerProgression(
  base: BaseSama,
  brut: unknown,
  mode: 'remplacer' | 'fusionner',
): Promise<ResultatImport> {
  const res = sauvegardeSchema.safeParse(brut)
  if (!res.success) {
    const premier = res.error.issues[0]
    throw new Error(
      `Ce fichier n’est pas une sauvegarde SAMA Trainer valide${premier ? ` (${premier.path.join('.') || 'racine'} : ${premier.message})` : ''}.`,
    )
  }
  const s = res.data
  let lignes = 0
  await base.transaction(
    'rw',
    [...TABLES_DONNEES.map((t) => base.table(t)), base.audio],
    async () => {
      if (mode === 'remplacer') {
        for (const t of TABLES_DONNEES) await base.table(t).clear()
        await base.audio.clear()
      }
      for (const t of TABLES_DONNEES) {
        const lignesTable = s.tables[t]
        await base.table(t).bulkPut(lignesTable)
        lignes += lignesTable.length
      }
      for (const { base64, ...meta } of s.audio) {
        await base.audio.put({ ...meta, blob: base64VersBlob(base64, meta.mime) })
      }
    },
  )
  return { lignes, audio: s.audio.length, preferences: s.preferences }
}

/** Efface toute la progression (après confirmation explicite dans l'interface). */
export async function effacerProgression(base: BaseSama): Promise<void> {
  await base.transaction(
    'rw',
    [...TABLES_DONNEES.map((t) => base.table(t)), base.audio],
    async () => {
      for (const t of TABLES_DONNEES) await base.table(t).clear()
      await base.audio.clear()
    },
  )
}
