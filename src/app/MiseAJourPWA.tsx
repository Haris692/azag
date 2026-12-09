import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useToasts } from '@/ui/toasts'

/**
 * Service worker : hors ligne et mises à jour.
 * La mise à jour n'est jamais appliquée d'office (un exercice en cours serait perdu) :
 * un message propose de recharger.
 */
export function MiseAJourPWA() {
  const afficher = useToasts((s) => s.afficher)
  const {
    offlineReady: [horsLignePret, setHorsLignePret],
    needRefresh: [majDispo, setMajDispo],
    updateServiceWorker,
  } = useRegisterSW()

  useEffect(() => {
    if (!horsLignePret) return
    afficher({ genre: 'succes', message: 'SAMA Trainer est prêt à fonctionner hors ligne.' })
    setHorsLignePret(false)
  }, [horsLignePret, setHorsLignePret, afficher])

  useEffect(() => {
    if (!majDispo) return
    afficher({
      genre: 'info',
      persistant: true,
      message:
        'Une nouvelle version est disponible. Termine ton exercice en cours, puis mets à jour.',
      action: { libelle: 'Mettre à jour', onClick: () => void updateServiceWorker(true) },
    })
    setMajDispo(false)
  }, [majDispo, setMajDispo, updateServiceWorker, afficher])

  return null
}
