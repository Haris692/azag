import { isRouteErrorResponse, useRouteError } from 'react-router'
import { useTitre } from './useTitre'
import { Avis } from '@/ui/Avis'
import { Bouton, LienBouton } from '@/ui/Bouton'
import { EnTetePage } from '@/ui/EnTetePage'

export function PageIntrouvable() {
  useTitre('Page introuvable')
  return (
    <>
      <EnTetePage
        titre="Page introuvable"
        description="Cette adresse ne correspond à aucune page de SAMA Trainer."
      />
      <LienBouton to="/">Retour au tableau de bord</LienBouton>
    </>
  )
}

/** Erreur de rendu ou de chargement d'un module (ex. nouvelle version déployée pendant l'utilisation). */
export function PageErreur() {
  const erreur = useRouteError()
  const message = isRouteErrorResponse(erreur)
    ? `${erreur.status} ${erreur.statusText}`
    : erreur instanceof Error
      ? erreur.message
      : String(erreur)
  const chunk =
    /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(message)
  return (
    <div className="mx-auto max-w-2xl p-6">
      <EnTetePage titre="Oups, quelque chose s’est mal passé" />
      <Avis
        genre="erreur"
        titre={
          chunk ? 'Une nouvelle version de l’app est peut-être disponible.' : 'Erreur inattendue'
        }
      >
        <p>
          {chunk
            ? 'Recharge la page pour la récupérer. Ta progression est conservée sur cet appareil.'
            : message}
        </p>
      </Avis>
      <div className="mt-4 flex gap-2">
        <Bouton onClick={() => window.location.reload()}>Recharger</Bouton>
        <LienBouton to="/" variante="secondaire" reloadDocument>
          Tableau de bord
        </LienBouton>
      </div>
    </div>
  )
}
