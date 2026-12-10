import { useSyncExternalStore } from 'react'

/**
 * Heure courante partagée, rafraîchie toutes les 30 secondes : les composants la lisent sans
 * appeler Date.now() pendant le rendu (rendu pur et stable).
 */
let instant = Date.now()
const abonnes = new Set<() => void>()
let minuterie: ReturnType<typeof setInterval> | undefined

function publier() {
  instant = Date.now()
  for (const f of abonnes) f()
}

function abonner(rappel: () => void) {
  abonnes.add(rappel)
  if (!minuterie) {
    instant = Date.now()
    minuterie = setInterval(publier, 30_000)
  }
  return () => {
    abonnes.delete(rappel)
    if (!abonnes.size && minuterie) {
      clearInterval(minuterie)
      minuterie = undefined
    }
  }
}

export function useMaintenant(): number {
  return useSyncExternalStore(
    abonner,
    () => instant,
    () => instant,
  )
}
