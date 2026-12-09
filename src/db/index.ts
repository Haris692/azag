import Dexie, { type Table } from 'dexie'
import type {
  Brouillon,
  CarteRevision,
  EnregistrementAudio,
  Favori,
  FicheDP,
  Parametre,
  SessionExercice,
  Tentative,
} from '@/schemas/sauvegarde'

/**
 * Base locale IndexedDB (aucune donnée ne quitte l'appareil).
 * Toute évolution du schéma passe par une nouvelle version Dexie + migration,
 * et par SCHEMA_VERSION côté export/import.
 */
export class BaseSama extends Dexie {
  tentatives!: Table<Tentative, string>
  cartes!: Table<CarteRevision, string>
  sessions!: Table<SessionExercice, string>
  brouillons!: Table<Brouillon, string>
  audio!: Table<EnregistrementAudio, string>
  favoris!: Table<Favori, string>
  parametres!: Table<Parametre, string>
  dp!: Table<FicheDP, string>

  constructor(nom = 'sama-trainer') {
    super(nom)
    this.version(1).stores({
      tentatives: 'id, itemId, module, date, correct',
      cartes: 'id, type, echeance',
      sessions: 'id, module, refId, debut',
      brouillons: 'id, module, maj',
      audio: 'id, sessionId, date',
      favoris: 'id, type',
      parametres: 'cle',
      dp: 'id, competence',
    })
  }
}

export const db = new BaseSama()

export const TABLES_DONNEES = [
  'tentatives',
  'cartes',
  'sessions',
  'brouillons',
  'favoris',
  'parametres',
  'dp',
] as const
