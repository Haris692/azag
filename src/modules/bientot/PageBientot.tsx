import { Hourglass } from 'lucide-react'
import { MODULES, PHASE_COURANTE } from '@/app/navigation'
import { useTitre } from '@/app/useTitre'
import { competence } from '@/data'
import { Badge } from '@/ui/Badge'
import { LienBouton } from '@/ui/Bouton'
import { Carte } from '@/ui/Carte'
import { EnTetePage } from '@/ui/EnTetePage'

/** Page affichée pour un module prévu dans une phase ultérieure. */
export function PageBientot({ moduleId }: { moduleId: string }) {
  const m = MODULES.find((x) => x.id === moduleId)
  useTitre(m?.libelle ?? 'Bientôt')
  if (!m) return null
  const Icone = m.icone
  return (
    <>
      <EnTetePage
        titre={m.libelle}
        surtitre={<Badge ton="info">Phase {m.phase} · bientôt disponible</Badge>}
        description={m.description}
      />
      <Carte className="flex flex-col items-start gap-4 sm:flex-row">
        <div className="rounded-xl bg-marque-100 p-3 text-marque-800 dark:bg-marque-900 dark:text-marque-100">
          <Icone aria-hidden className="size-8" />
        </div>
        <div className="space-y-3">
          <p className="flex items-center gap-2 font-medium">
            <Hourglass aria-hidden className="size-4" />
            Ce module arrive avec la phase {m.phase} (phase livrée actuellement : {PHASE_COURANTE}).
          </p>
          {m.competences.length > 0 && (
            <div>
              <p className="mb-1 text-sm texte-doux">Compétences du REAC travaillées :</p>
              <ul className="flex flex-wrap gap-2">
                {m.competences.map((id) => (
                  <li key={id}>
                    <LienBouton
                      to={`/referentiel/${id}`}
                      variante="secondaire"
                      taille="sm"
                      title={competence(id)?.intitule}
                    >
                      {id}
                    </LienBouton>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {m.ordinateur && (
            <p className="text-sm texte-doux">
              Ce simulateur sera plus confortable sur ordinateur, comme au travail.
            </p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <LienBouton to="/referentiel">Explorer le référentiel</LienBouton>
            <LienBouton to="/" variante="secondaire">
              Tableau de bord
            </LienBouton>
          </div>
        </div>
      </Carte>
    </>
  )
}
