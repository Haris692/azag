import { useEffect } from 'react'

/** Titre de l'onglet du navigateur (lu par les lecteurs d'écran au changement de page). */
export function useTitre(titre: string) {
  useEffect(() => {
    document.title = titre ? `${titre} · SAMA Trainer` : 'SAMA Trainer'
  }, [titre])
}
