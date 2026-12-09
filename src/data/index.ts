/**
 * Données de référence, validées au build (scripts/validate-content.ts) et de nouveau
 * analysées ici pour obtenir des types exacts et les valeurs par défaut des schémas.
 */
import { examenSchema } from '@/schemas/examen'
import { referentielSchema } from '@/schemas/referentiel'
import { reglementaireSchema } from '@/schemas/reglementaire'
import { structuresSchema } from '@/schemas/structures'
import { indexer } from '@/engine/reglementaire'
import examenBrut from './examen.json'
import referentielBrut from './referentiel.json'
import reglementaireBrut from './reglementaire.json'
import structuresBrut from './structures.json'

export const referentiel = referentielSchema.parse(referentielBrut)
export const examen = examenSchema.parse(examenBrut)
export const reglementaire = reglementaireSchema.parse(reglementaireBrut)
export const structures = structuresSchema.parse(structuresBrut)
export const indexReglementaire = indexer(reglementaire)

export function competence(id: string) {
  return referentiel.competences.find((c) => c.id === id)
}
