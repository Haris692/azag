/**
 * Synthèse vocale (Web Speech API), entièrement locale au navigateur.
 * iOS : la voix doit être « débloquée » par un premier appel dans un geste utilisateur ;
 * on annule toujours la lecture en cours avant d'en lancer une nouvelle.
 */

export type Langue = 'fr-FR' | 'en-GB' | 'en-US'

export function syntheseDisponible(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

let debloquee = false

/** À appeler depuis un clic ou une touche (iOS). */
export function debloquerVoix(): void {
  if (!syntheseDisponible() || debloquee) return
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  window.speechSynthesis.speak(u)
  debloquee = true
}

export function voixPour(langue: Langue): SpeechSynthesisVoice | undefined {
  if (!syntheseDisponible()) return undefined
  const voix = window.speechSynthesis.getVoices()
  const prefixe = langue.slice(0, 2)
  return (
    voix.find((v) => v.lang.replace('_', '-') === langue) ??
    voix.find((v) => v.lang.toLowerCase().startsWith(prefixe))
  )
}

export function arreterLecture(): void {
  if (syntheseDisponible()) window.speechSynthesis.cancel()
}

/** Lit un texte ; renvoie une promesse résolue à la fin (ou à l'annulation). */
export function lire(
  texte: string,
  options: { langue?: Langue; debit?: number } = {},
): Promise<void> {
  if (!syntheseDisponible() || !texte.trim()) return Promise.resolve()
  debloquerVoix()
  arreterLecture()
  const langue = options.langue ?? 'fr-FR'
  const u = new SpeechSynthesisUtterance(texte)
  u.lang = langue
  u.rate = options.debit ?? 0.95
  const v = voixPour(langue)
  if (v) u.voice = v
  return new Promise((resolve) => {
    u.onend = () => resolve()
    u.onerror = () => resolve()
    window.speechSynthesis.speak(u)
  })
}
