import { Link } from 'react-router'
import { CalendarClock, ShieldCheck } from 'lucide-react'
import { MODULES, PHASE_COURANTE, disponible } from '@/app/navigation'
import { PARAMETRES, useParametre } from '@/app/parametres'
import { useTitre } from '@/app/useTitre'
import { referentiel } from '@/data'
import { dateFr, joursAvant } from '@/lib/format'
import { Badge } from '@/ui/Badge'
import { LienBouton } from '@/ui/Bouton'
import { Carte } from '@/ui/Carte'
import { EnTetePage } from '@/ui/EnTetePage'

function CompteARebours() {
  const date = useParametre<string>(PARAMETRES.dateExamen, '')
  if (!date) {
    return (
      <Carte className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <CalendarClock
          aria-hidden
          className="size-8 shrink-0 text-marque-700 dark:text-marque-300"
        />
        <p className="flex-1">
          Indique la date de ton épreuve pour afficher le compte à rebours et, bientôt, ton plan de
          révision.
        </p>
        <LienBouton to="/parametres" variante="secondaire">
          Saisir ma date
        </LienBouton>
      </Carte>
    )
  }
  const j = joursAvant(date)
  return (
    <Carte className="flex items-center gap-4">
      <CalendarClock aria-hidden className="size-8 shrink-0 text-marque-700 dark:text-marque-300" />
      <div>
        <p className="text-2xl font-bold">
          {j > 1
            ? `J-${j}`
            : j === 1
              ? 'Demain !'
              : j === 0
                ? 'C’est aujourd’hui !'
                : 'Épreuve passée'}
        </p>
        <p className="text-sm texte-doux">Épreuve le {dateFr(date)}</p>
      </div>
    </Carte>
  )
}

export default function PageAccueil() {
  useTitre('')
  const phases = [...new Set(MODULES.map((m) => m.phase))].filter((p) => p > PHASE_COURANTE).sort()
  return (
    <>
      <EnTetePage
        titre="Bienvenue sur SAMA Trainer"
        description={`Ton entraînement au titre professionnel ${referentiel.meta.titre} (${referentiel.meta.codeTitre}, ${referentiel.meta.rncp.replace('RNCP', 'RNCP ')}). Tout est aligné sur les compétences et les critères de performance du REAC.`}
      />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <CompteARebours />
          <section aria-labelledby="titre-titre">
            <h2 id="titre-titre" className="mb-2 text-lg font-semibold">
              Ton titre en bref
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {referentiel.activites.map((a) => (
                <Carte key={a.id} className="space-y-2">
                  <Badge ton="marque">{a.ccp}</Badge>
                  <p className="font-medium">{a.intitule}</p>
                  <ul className="flex flex-wrap gap-1.5">
                    {a.competences.map((id) => (
                      <li key={id}>
                        <Link
                          to={`/referentiel/${id}`}
                          className="rounded-md relief px-2 py-0.5 font-mono text-xs font-semibold hover:underline"
                        >
                          {id}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Carte>
              ))}
            </div>
          </section>
          <div className="flex flex-wrap gap-2">
            <LienBouton to="/referentiel">Explorer le référentiel</LienBouton>
            <LienBouton to="/referentiel?onglet=epreuves" variante="secondaire">
              Les épreuves
            </LienBouton>
            <LienBouton to="/couverture" variante="secondaire">
              Couverture du REAC
            </LienBouton>
          </div>
        </div>

        <aside className="space-y-5">
          <Carte>
            <h2 className="mb-3 font-semibold">Ce qui arrive</h2>
            <ol className="space-y-3 text-sm">
              {phases.map((p) => (
                <li key={p}>
                  <p className="font-medium">Phase {p}</p>
                  <p className="texte-doux">
                    {MODULES.filter((m) => m.phase === p && !disponible(m))
                      .map((m) => m.libelle)
                      .join(' · ')}
                  </p>
                </li>
              ))}
            </ol>
          </Carte>
          <Carte className="flex gap-3 text-sm">
            <ShieldCheck
              aria-hidden
              className="size-5 shrink-0 text-marque-700 dark:text-marque-300"
            />
            <p>
              Aucun compte, aucun suivi : ta progression reste sur cet appareil. Pense à l’
              <Link to="/parametres" className="underline underline-offset-2">
                exporter
              </Link>{' '}
              de temps en temps.
            </p>
          </Carte>
        </aside>
      </div>
    </>
  )
}
