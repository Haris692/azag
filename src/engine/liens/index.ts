/**
 * Liens automatiques vers le glossaire : repère dans un texte (explication d'une question,
 * définition d'un terme) les termes du glossaire qu'il cite.
 *
 * - Les formes longues (terme, synonymes) sont cherchées sans tenir compte des accents ni de
 *   la casse, en mots entiers.
 * - Les sigles (abréviation en majuscules) sont cherchés tels quels, en mots entiers, pour ne
 *   pas confondre « AME » et « âme ».
 * - Les éléments de terminologie (« -ite », « gastr(o)- ») ne sont pas cherchés.
 */
import { normaliser } from '@/lib/texte'

export interface TermeLiable {
  id: string
  terme: string
  abreviation?: string | undefined
  synonymes?: readonly string[]
}

interface Motif {
  id: string
  re: RegExp
  normalise: boolean
  longueur: number
}

const echapper = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const LETTRE = 'a-z0-9\u00c0-\u024f'

export class IndexLiens {
  private motifs: Motif[] = []

  constructor(termes: readonly TermeLiable[]) {
    for (const t of termes) {
      const formes = [t.terme, ...(t.synonymes ?? [])]
      for (const f of formes) {
        if (/^[-(]|[-)]$/.test(f.trim())) continue
        const n = normaliser(f)
        if (n.length < 4) continue
        this.motifs.push({
          id: t.id,
          re: new RegExp(`(^|[^${LETTRE}])${echapper(n)}(?![${LETTRE}])`),
          normalise: true,
          longueur: n.length,
        })
      }
      const a = t.abreviation?.trim()
      if (a && a.length >= 2 && /[A-Z]/.test(a)) {
        this.motifs.push({
          id: t.id,
          re: new RegExp(`(^|[^A-Za-z0-9\u00c0-\u024f])${echapper(a)}(?![A-Za-z0-9\u00c0-\u024f])`),
          normalise: false,
          longueur: a.length,
        })
      }
    }
    // les formes les plus longues d'abord : « insuffisance cardiaque » avant « insuffisance »
    this.motifs.sort((x, y) => y.longueur - x.longueur)
  }

  /** Identifiants des termes cités (sans doublon, dans l'ordre de longueur décroissante). */
  trouver(texte: string, max = 8, exclus: readonly string[] = []): string[] {
    const n = normaliser(texte)
    const trouves: string[] = []
    for (const m of this.motifs) {
      if (trouves.length >= max) break
      if (trouves.includes(m.id) || exclus.includes(m.id)) continue
      if (m.re.test(m.normalise ? n : texte)) trouves.push(m.id)
    }
    return trouves
  }
}
