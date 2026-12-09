import { useEffect, useState } from 'react'
import { chargerItemsCouvrants, compterContenu } from '@/content/charger'
import type { CollectionId } from '@/content/collections'
import { referentiel } from '@/data'
import { calculerCouverture, type Couverture } from '@/engine/coverage'

export interface EtatCouverture {
  couverture: Couverture
  contenu: Record<CollectionId, number>
}

/** Couverture du REAC par le contenu de l'app, calculée dans le navigateur. */
export function useCouverture(): { etat?: EtatCouverture; erreur?: string } {
  const [res, setRes] = useState<{ etat?: EtatCouverture; erreur?: string }>({})
  useEffect(() => {
    let actif = true
    Promise.all([chargerItemsCouvrants(), compterContenu()])
      .then(([items, contenu]) => {
        if (actif) setRes({ etat: { couverture: calculerCouverture(referentiel, items), contenu } })
      })
      .catch((e: unknown) => {
        if (actif) setRes({ erreur: e instanceof Error ? e.message : String(e) })
      })
    return () => {
      actif = false
    }
  }, [])
  return res
}
