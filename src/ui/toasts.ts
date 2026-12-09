import { create } from 'zustand'

export interface Toast {
  id: number
  message: string
  genre: 'info' | 'succes' | 'erreur'
  action?: { libelle: string; onClick: () => void }
  persistant?: boolean
}

interface EtatToasts {
  toasts: Toast[]
  afficher: (t: Omit<Toast, 'id'>) => number
  fermer: (id: number) => void
}

let compteur = 0
export const useToasts = create<EtatToasts>((set, get) => ({
  toasts: [],
  afficher: (t) => {
    const id = ++compteur
    set({ toasts: [...get().toasts, { ...t, id }] })
    if (!t.persistant) setTimeout(() => get().fermer(id), 6000)
    return id
  },
  fermer: (id) => set({ toasts: get().toasts.filter((x) => x.id !== id) }),
}))
