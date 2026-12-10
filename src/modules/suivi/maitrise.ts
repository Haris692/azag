import { useMemo } from 'react'
import { useMaintenant } from '@/lib/temps'
import { examen, referentiel } from '@/data'
import {
  maitriseCompetence,
  maitriseParCritere,
  type MaitriseCompetence,
  type MaitriseCritere,
} from '@/engine/maitrise'
import type { StatutCritere, Tentative } from '@/schemas/sauvegarde'

export interface Maitrise {
  parCritere: Map<string, MaitriseCritere>
  competences: MaitriseCompetence[]
}

/** Maîtrise de chaque critère et de chaque compétence, d'après les tentatives. */
export function useMaitrise(tentatives: readonly Tentative[] | undefined): Maitrise {
  const maintenant = useMaintenant()
  return useMemo(() => {
    const resultats = (tentatives ?? []).flatMap((t) =>
      t.criteres.map((c) => ({ id: c.id, score: c.score, date: t.date })),
    )
    const parCritere = maitriseParCritere(resultats, examen.seuils, maintenant)
    const competences = referentiel.competences.map((c) =>
      maitriseCompetence(
        c.id,
        c.criteres.map((cr) => cr.id),
        parCritere,
      ),
    )
    return { parCritere, competences }
  }, [tentatives, maintenant])
}

export const LIBELLES_STATUTS: Record<StatutCritere, string> = {
  atteint: 'atteint',
  partiel: 'partiellement atteint',
  'non-atteint': 'non atteint',
}

export const SYMBOLES_STATUTS: Record<StatutCritere, string> = {
  atteint: '✓',
  partiel: '~',
  'non-atteint': '✕',
}
