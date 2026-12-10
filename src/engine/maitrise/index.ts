/**
 * Maîtrise des critères de performance du REAC, calculée à partir des tentatives.
 *
 * - Maîtrise d'un critère = moyenne de ses résultats, pondérée par l'ancienneté :
 *   un résultat perd la moitié de son poids tous les `demiVieJours` jours.
 * - Statut (atteint, partiel, non atteint) selon les seuils de examen.json.
 * - Maîtrise d'une compétence = moyenne de ses critères, un critère jamais travaillé comptant
 *   pour 0 : la jauge ne monte qu'en travaillant tous les critères.
 */
import type { StatutCritere } from '@/schemas/sauvegarde'

export interface Seuils {
  atteint: number
  partiel: number
}

export interface ResultatDate {
  /** Identifiant du critère (ex. « CP1.CR2 »). */
  id: string
  score: number
  date: number
}

export interface MaitriseCritere {
  id: string
  score: number
  statut: StatutCritere
  /** Nombre de résultats pris en compte. */
  n: number
  dernier: number
}

export const DEMI_VIE_JOURS = 21
const JOUR = 86_400_000

export function statutDepuisScore(score: number, seuils: Seuils): StatutCritere {
  if (score >= seuils.atteint) return 'atteint'
  if (score >= seuils.partiel) return 'partiel'
  return 'non-atteint'
}

export function poidsAnciennete(date: number, maintenant: number, demiVieJours = DEMI_VIE_JOURS) {
  const age = Math.max(0, (maintenant - date) / JOUR)
  return Math.pow(0.5, age / demiVieJours)
}

/** Maîtrise de chaque critère ayant au moins un résultat. */
export function maitriseParCritere(
  resultats: readonly ResultatDate[],
  seuils: Seuils,
  maintenant: number,
  demiVieJours = DEMI_VIE_JOURS,
): Map<string, MaitriseCritere> {
  const acc = new Map<string, { somme: number; poids: number; n: number; dernier: number }>()
  for (const r of resultats) {
    const p = poidsAnciennete(r.date, maintenant, demiVieJours)
    const a = acc.get(r.id) ?? { somme: 0, poids: 0, n: 0, dernier: 0 }
    a.somme += Math.max(0, Math.min(1, r.score)) * p
    a.poids += p
    a.n += 1
    a.dernier = Math.max(a.dernier, r.date)
    acc.set(r.id, a)
  }
  const out = new Map<string, MaitriseCritere>()
  for (const [id, a] of acc) {
    const score = a.poids > 0 ? a.somme / a.poids : 0
    out.set(id, { id, score, statut: statutDepuisScore(score, seuils), n: a.n, dernier: a.dernier })
  }
  return out
}

export interface MaitriseCompetence {
  id: string
  /** Moyenne sur tous les critères (non travaillé = 0). */
  score: number
  /** Moyenne sur les seuls critères travaillés (null si aucun). */
  scoreTravailles: number | null
  travailles: number
  total: number
  criteres: { id: string; maitrise: MaitriseCritere | null }[]
}

export function maitriseCompetence(
  id: string,
  criteres: readonly string[],
  parCritere: ReadonlyMap<string, MaitriseCritere>,
): MaitriseCompetence {
  const liste = criteres.map((c) => ({ id: c, maitrise: parCritere.get(c) ?? null }))
  const travailles = liste.filter((c) => c.maitrise)
  const somme = travailles.reduce((s, c) => s + (c.maitrise?.score ?? 0), 0)
  return {
    id,
    score: liste.length ? somme / liste.length : 0,
    scoreTravailles: travailles.length ? somme / travailles.length : null,
    travailles: travailles.length,
    total: liste.length,
    criteres: liste,
  }
}

/**
 * Compétences à travailler en priorité : les plus faibles d'abord ; à score égal,
 * celles qui ont le plus de critères jamais travaillés.
 */
export function prioriser(competences: readonly MaitriseCompetence[], n = 3): MaitriseCompetence[] {
  return [...competences]
    .sort((a, b) => a.score - b.score || b.total - b.travailles - (a.total - a.travailles))
    .slice(0, n)
}

/** Critères les plus faibles d'une compétence (non travaillés en premier). */
export function criteresFaibles(c: MaitriseCompetence, n = 2) {
  return [...c.criteres]
    .sort((a, b) => (a.maitrise?.score ?? -1) - (b.maitrise?.score ?? -1))
    .slice(0, n)
}

/** Série de jours consécutifs avec au moins une activité, jusqu'à aujourd'hui (ou hier). */
export function serieJours(dates: readonly number[], maintenant: number): number {
  const jours = new Set(dates.map(cleJour))
  const d = new Date(maintenant)
  let curseur = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  if (!jours.has(cleJour(curseur.getTime()))) {
    curseur = new Date(curseur.getFullYear(), curseur.getMonth(), curseur.getDate() - 1)
    if (!jours.has(cleJour(curseur.getTime()))) return 0
  }
  let n = 0
  while (jours.has(cleJour(curseur.getTime()))) {
    n++
    curseur = new Date(curseur.getFullYear(), curseur.getMonth(), curseur.getDate() - 1)
  }
  return n
}

/** « 2026-12-10 » en heure locale. */
export function cleJour(t: number): string {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Nombre d'activités par jour sur les `n` derniers jours (le plus ancien d'abord). */
export function activiteParJour(dates: readonly number[], maintenant: number, n: number) {
  const compte = new Map<string, number>()
  for (const t of dates) compte.set(cleJour(t), (compte.get(cleJour(t)) ?? 0) + 1)
  const d = new Date(maintenant)
  return Array.from({ length: n }, (_, i) => {
    const jour = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (n - 1 - i))
    const cle = cleJour(jour.getTime())
    return { jour: cle, n: compte.get(cle) ?? 0 }
  })
}
