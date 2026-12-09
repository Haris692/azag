import type { z } from 'zod'
import { termeSchema } from '@/schemas/glossaire'
import { questionSchema } from '@/schemas/questions'
import { scenarioAccueilSchema, scenarioAgendaSchema } from '@/schemas/scenarios'

/**
 * Collections de contenu pédagogique. Chaque collection est un dossier de src/content/
 * contenant des fichiers JSON : chaque fichier est un tableau d'éléments.
 * Ajouter un terme ou une question = ajouter un objet dans un de ces fichiers (cf. README).
 */
export const COLLECTIONS = {
  glossaire: { dossier: 'glossaire', libelle: 'Glossaire', schema: termeSchema },
  questions: { dossier: 'questions', libelle: 'QCM et quiz', schema: questionSchema },
  'scenarios-accueil': { dossier: 'scenarios/accueil', libelle: 'Scénarios d’accueil', schema: scenarioAccueilSchema },
  'scenarios-agenda': { dossier: 'scenarios/agenda', libelle: 'Scénarios d’agenda', schema: scenarioAgendaSchema },
} as const satisfies Record<string, { dossier: string; libelle: string; schema: z.ZodType }>

export type CollectionId = keyof typeof COLLECTIONS
export type ElementDe<C extends CollectionId> = z.infer<(typeof COLLECTIONS)[C]['schema']>

/** Forme minimale d'un élément de contenu pour le calcul de couverture du REAC. */
export function versItemCouvrant(collection: CollectionId, data: ElementDe<CollectionId>) {
  return {
    id: data.id,
    collection,
    competences: data.competences,
    couvre: data.couvre,
    criteres: 'criteres' in data && Array.isArray(data.criteres) ? (data.criteres as string[]) : [],
  }
}
