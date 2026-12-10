/** Minuscules, sans accents, apostrophes et espaces normalisés (recherche, comparaison). */
export function normaliser(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘`]/g, "'")
    .replace(/[\s\u00a0\u202f]+/g, ' ')
    .trim()
    .toLowerCase()
}

/** Comparaison d'une saisie : casse, espaces et apostrophes ignorés, accents conservés. */
export function egalSaisie(a: string, b: string): boolean {
  const n = (s: string) =>
    s
      .normalize('NFC')
      .replace(/[’‘`]/g, "'")
      .replace(/[\s\u00a0\u202f]+/g, ' ')
      .trim()
      .toLowerCase()
  return n(a) === n(b)
}

/** Première lettre « A–Z » d'un terme (préfixes « -ite », « (o) » ignorés), « # » sinon. */
export function initiale(s: string): string {
  const l = normaliser(s)
    .replace(/^[^a-z0-9]+/, '')
    .charAt(0)
    .toUpperCase()
  return /[A-Z]/.test(l) ? l : '#'
}

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
export function aleatoire(graine: number): () => number {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Mélange de Fisher-Yates (copie). */
export function melanger<T>(liste: readonly T[], hasard: () => number = Math.random): T[] {
  const out = [...liste]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1))
    ;[out[i], out[j]] = [out[j] as T, out[i] as T]
  }
  return out
}

/** Hachage simple d'une chaîne (graine d'un tirage du jour). */
export function hacher(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Tire n éléments distincts de `liste` en excluant `exclus` (distracteurs d'un jeu). */
export function tirer<T>(
  liste: readonly T[],
  n: number,
  exclus: (t: T) => boolean,
  hasard = Math.random,
): T[] {
  return melanger(
    liste.filter((t) => !exclus(t)),
    hasard,
  ).slice(0, n)
}

export function pluriel(n: number, singulier: string, plurielForme = `${singulier}s`): string {
  return `${n} ${n > 1 ? plurielForme : singulier}`
}
