// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BaseSama } from '@/db'
import {
  base64VersBlob,
  blobVersBase64,
  effacerProgression,
  exporterProgression,
  importerProgression,
} from '@/db/sauvegarde'
import { SCHEMA_VERSION } from '@/schemas/sauvegarde'

let n = 0
let base: BaseSama

beforeEach(() => {
  base = new BaseSama(`test-${++n}`)
})
afterEach(async () => {
  await base.delete()
})

async function remplir(b: BaseSama) {
  await b.tentatives.add({
    id: 't1',
    itemId: 'q-cp1-001',
    module: 'qcm',
    competences: ['CP1'],
    date: 1_700_000_000_000,
    correct: false,
    score: 0,
    criteres: [{ id: 'CP1.CR1', statut: 'non-atteint', score: 0 }],
  })
  await b.cartes.add({
    id: 'gloss-gastroscopie',
    type: 'terme',
    facilite: 2.5,
    intervalleJours: 1,
    repetitions: 1,
    echeance: 1_700_086_400_000,
  })
  await b.parametres.put({ cle: 'dateExamen', valeur: '2027-03-15' })
  await b.dp.add({
    id: 'dp-1',
    competence: 'CP2',
    titre: 'Réorganiser un planning',
    contexte: 'Stage',
    actions: '',
    moyens: '',
    avecQui: '',
    resultat: '',
    bilan: '',
    maj: 1,
  })
  await b.audio.add({
    id: 'a1',
    date: 1,
    mime: 'audio/webm',
    blob: new Blob([new Uint8Array([1, 2, 3, 250])], { type: 'audio/webm' }),
  })
}

describe('export et import de la progression', () => {
  it('base64 aller-retour sans perte', async () => {
    const octets = new Uint8Array(100_000).map((_, i) => i % 256)
    const b64 = await blobVersBase64(new Blob([octets]))
    const retour = new Uint8Array(
      await base64VersBlob(b64, 'application/octet-stream').arrayBuffer(),
    )
    expect(retour).toEqual(octets)
  })

  it('exporte toutes les tables, avec la version du schéma et sans audio par défaut', async () => {
    await remplir(base)
    const s = await exporterProgression(base, {
      inclureAudio: false,
      preferences: { 'sama.theme': 'sombre' },
      maintenant: new Date('2026-12-09T10:00:00Z'),
    })
    expect(s.application).toBe('sama-trainer')
    expect(s.schemaVersion).toBe(SCHEMA_VERSION)
    expect(s.exporteLe).toBe('2026-12-09T10:00:00.000Z')
    expect(s.tables.tentatives).toHaveLength(1)
    expect(s.tables.cartes).toHaveLength(1)
    expect(s.tables.parametres).toEqual([{ cle: 'dateExamen', valeur: '2027-03-15' }])
    expect(s.tables.dp).toHaveLength(1)
    expect(s.audio).toEqual([])
    expect(s.preferences).toEqual({ 'sama.theme': 'sombre' })
  })

  it('restaure une sauvegarde (JSON) dans une base vide, audio compris', async () => {
    await remplir(base)
    const json = JSON.parse(JSON.stringify(await exporterProgression(base, { inclureAudio: true })))
    const cible = new BaseSama(`test-cible-${n}`)
    try {
      const r = await importerProgression(cible, json, 'remplacer')
      expect(r.lignes).toBe(4)
      expect(r.audio).toBe(1)
      expect(await cible.tentatives.get('t1')).toMatchObject({
        itemId: 'q-cp1-001',
        correct: false,
      })
      const audio = await cible.audio.get('a1')
      expect(new Uint8Array(await (audio?.blob as Blob).arrayBuffer())).toEqual(
        new Uint8Array([1, 2, 3, 250]),
      )
    } finally {
      await cible.delete()
    }
  })

  it('« fusionner » garde l’existant, « remplacer » l’efface', async () => {
    await remplir(base)
    const sauvegarde = await exporterProgression(base, { inclureAudio: false })
    await base.tentatives.add({
      id: 't2',
      itemId: 'q2',
      module: 'qcm',
      competences: [],
      date: 2,
      correct: true,
      score: 1,
      criteres: [],
    })

    await importerProgression(base, sauvegarde, 'fusionner')
    expect(await base.tentatives.count()).toBe(2)

    await importerProgression(base, sauvegarde, 'remplacer')
    expect(await base.tentatives.count()).toBe(1)
    expect(await base.audio.count()).toBe(0)
  })

  it('refuse un fichier qui n’est pas une sauvegarde valide, sans rien modifier', async () => {
    await remplir(base)
    await expect(importerProgression(base, { foo: 1 }, 'remplacer')).rejects.toThrow(
      /pas une sauvegarde SAMA Trainer valide/,
    )
    await expect(
      importerProgression(
        base,
        {
          application: 'sama-trainer',
          schemaVersion: SCHEMA_VERSION + 1,
          exporteLe: new Date().toISOString(),
          tables: {},
        },
        'remplacer',
      ),
    ).rejects.toThrow(/schemaVersion/)
    expect(await base.tentatives.count()).toBe(1)
  })

  it('accepte une sauvegarde minimale (tables absentes = vides)', async () => {
    const r = await importerProgression(
      base,
      {
        application: 'sama-trainer',
        schemaVersion: 1,
        exporteLe: '2026-12-09T10:00:00.000Z',
        tables: {},
      },
      'fusionner',
    )
    expect(r).toEqual({ lignes: 0, audio: 0, preferences: {} })
  })

  it('effacerProgression vide toutes les tables', async () => {
    await remplir(base)
    await effacerProgression(base)
    for (const t of base.tables) expect(await t.count(), t.name).toBe(0)
  })
})
