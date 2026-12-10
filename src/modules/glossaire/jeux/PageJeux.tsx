import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { useTitre } from '@/app/useTitre'
import { pluriel } from '@/lib/texte'
import { Carte } from '@/ui/Carte'
import { EnTetePage } from '@/ui/EnTetePage'
import { useGlossaire } from '../outils'
import { JEUX, TOURS_PAR_PARTIE, eligibles, type JeuId } from './generer'

export default function PageJeux() {
  useTitre('Mini-jeux du glossaire')
  const { termes } = useGlossaire()
  return (
    <>
      <EnTetePage
        surtitre={
          <Link to="/glossaire" className="hover:underline">
            Glossaire
          </Link>
        }
        titre="Mini-jeux"
        description={`Des parties de ${TOURS_PAR_PARTIE} questions. Chaque erreur revient dans tes flashcards et ton carnet d’erreurs. Au clavier : touches 1 à 4.`}
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(JEUX) as JeuId[]).map((id) => (
          <li key={id}>
            <Link to={`/glossaire/jeux/${id}`} className="group block h-full">
              <Carte className="flex h-full flex-col gap-2 group-hover:border-marque-500">
                <h2 className="text-lg font-semibold group-hover:underline">{JEUX[id].titre}</h2>
                <p className="flex-1 text-sm texte-doux">{JEUX[id].description}</p>
                <p className="flex items-center justify-between text-sm">
                  <span className="texte-doux">
                    {pluriel(eligibles(id, termes).length, 'terme')}
                  </span>
                  <ArrowRight aria-hidden className="size-4" />
                </p>
              </Carte>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
