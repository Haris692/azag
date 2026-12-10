import { useEffect, useState } from 'react'
import { Square, Volume2 } from 'lucide-react'
import { arreterLecture, lire, syntheseDisponible, type Langue } from '@/lib/speech'
import { Bouton } from './Bouton'

/** Lit un texte à voix haute (synthèse vocale du navigateur, sans réseau). */
export function BoutonEcouter({
  texte,
  langue = 'fr-FR',
  libelle = 'Écouter',
  taille = 'sm',
}: {
  texte: string
  langue?: Langue
  libelle?: string
  taille?: 'sm' | 'md'
}) {
  const [enCours, setEnCours] = useState(false)
  useEffect(() => () => arreterLecture(), [])
  if (!syntheseDisponible()) return null
  return (
    <Bouton
      variante="secondaire"
      taille={taille}
      aria-pressed={enCours}
      icone={
        enCours ? (
          <Square aria-hidden className="size-4" />
        ) : (
          <Volume2 aria-hidden className="size-4" />
        )
      }
      onClick={() => {
        if (enCours) {
          arreterLecture()
          setEnCours(false)
          return
        }
        setEnCours(true)
        void lire(texte, { langue }).then(() => setEnCours(false))
      }}
    >
      {enCours ? 'Arrêter' : libelle}
    </Bouton>
  )
}
