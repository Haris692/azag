import { Link } from 'react-router'
import {
  BookOpen,
  CalendarClock,
  Flame,
  Gamepad2,
  GaugeCircle,
  ListChecks,
  ShieldCheck,
  SquareStack,
  Target,
  TriangleAlert,
} from 'lucide-react'
import { MODULES, PHASE_COURANTE, disponible } from '@/app/navigation'
import { PARAMETRES, useParametre } from '@/app/parametres'
import { useTitre } from '@/app/useTitre'
import { useCollection } from '@/content/useContenu'
import { referentiel } from '@/data'
import { dernieresTentatives, useCartes, useTentatives } from '@/db/progression'
import { cleJour, criteresFaibles, prioriser, serieJours } from '@/engine/maitrise'
import { cartesDues } from '@/engine/srs'
import { dateFr, joursAvant } from '@/lib/format'
import { pluriel } from '@/lib/texte'
import { useMaintenant } from '@/lib/temps'
import { Badge } from '@/ui/Badge'
import { LienBouton } from '@/ui/Bouton'
import { Carte } from '@/ui/Carte'
import { EnTetePage } from '@/ui/EnTetePage'
import { BarreProgression, Jauge } from '@/ui/Jauge'
import { resoudre, termeDuJour } from '../glossaire/outils'
import { CarteCriteres } from '../suivi/CarteCriteres'
import { useMaitrise, type Maitrise } from '../suivi/maitrise'

function CompteARebours({ date }: { date: string }) {
  if (!date) {
    return (
      <Carte className="flex h-full flex-col gap-3">
        <CalendarClock aria-hidden className="size-6 text-marque-700 dark:text-marque-300" />
        <p className="flex-1 text-sm">
          Indique la date de ton épreuve pour le compte à rebours et le plan de révision.
        </p>
        <LienBouton to="/parametres" variante="secondaire" taille="sm">
          Saisir ma date
        </LienBouton>
      </Carte>
    )
  }
  const j = joursAvant(date)
  return (
    <Carte className="flex h-full flex-col gap-1">
      <CalendarClock aria-hidden className="size-6 text-marque-700 dark:text-marque-300" />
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
    </Carte>
  )
}

function Indicateurs({
  dates,
  objectif,
  dateExamen,
}: {
  dates: number[]
  objectif: number
  dateExamen: string
}) {
  const maintenant = useMaintenant()
  const aujourdhui = cleJour(maintenant)
  const duJour = dates.filter((t) => cleJour(t) === aujourdhui).length
  const serie = serieJours(dates, maintenant)
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <CompteARebours date={dateExamen} />
      <Carte className="flex flex-col gap-2">
        <Target aria-hidden className="size-6 text-marque-700 dark:text-marque-300" />
        <p className="text-2xl font-bold">
          {duJour} / {objectif}
        </p>
        <p className="text-sm texte-doux">réponses aujourd’hui (objectif du jour)</p>
        <BarreProgression valeur={duJour / Math.max(1, objectif)} libelle="Objectif du jour" />
      </Carte>
      <Carte className="flex flex-col gap-1">
        <Flame aria-hidden className="size-6 text-orange-600 dark:text-orange-400" />
        <p className="text-2xl font-bold">{pluriel(serie, 'jour')}</p>
        <p className="text-sm texte-doux">
          {serie
            ? 'de suite avec au moins une révision'
            : 'Révise aujourd’hui pour lancer ta série'}
        </p>
      </Carte>
    </div>
  )
}

function AReviser({ dues, erreurs }: { dues: number; erreurs: number }) {
  return (
    <Carte className="space-y-3">
      <h2 className="font-semibold">À réviser aujourd’hui</h2>
      <div className="grid gap-2 sm:grid-cols-2">
        <Link
          to="/flashcards"
          className="flex items-center gap-3 rounded-xl relief p-3 hover:underline"
        >
          <SquareStack aria-hidden className="size-5 shrink-0" />
          <span>
            <strong>{pluriel(dues, 'carte')}</strong> en révision espacée
          </span>
        </Link>
        <Link
          to="/qcm?mode=erreurs"
          className="flex items-center gap-3 rounded-xl relief p-3 hover:underline"
        >
          <TriangleAlert aria-hidden className="size-5 shrink-0" />
          <span>
            <strong>{pluriel(erreurs, 'question')}</strong> ratée{erreurs > 1 ? 's' : ''} à refaire
          </span>
        </Link>
      </div>
    </Carte>
  )
}

function PlanRevision({ m, dateExamen }: { m: Maitrise; dateExamen: string }) {
  const pro = new Set(
    referentiel.competences.filter((c) => c.type === 'professionnelle').map((c) => c.id),
  )
  const priorites = prioriser(
    m.competences.filter((c) => pro.has(c.id as never)),
    3,
  )
  const j = dateExamen ? joursAvant(dateExamen) : null
  return (
    <Carte className="space-y-4">
      <div>
        <h2 className="font-semibold">Ton plan de révision</h2>
        <p className="text-sm texte-doux">
          {j !== null && j > 0
            ? `Il reste ${pluriel(j, 'jour')} : commence par ces compétences, les plus faibles.`
            : 'Les compétences les plus faibles d’abord, et leurs critères les moins travaillés.'}
        </p>
      </div>
      <ol className="space-y-3">
        {priorites.map((c) => {
          const comp = referentiel.competences.find((x) => x.id === c.id)
          return (
            <li key={c.id} className="rounded-xl relief p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge ton="marque">{c.id}</Badge>
                <span className="font-medium">{comp?.intitule}</span>
                <span className="text-sm texte-doux">· maîtrise {Math.round(c.score * 100)} %</span>
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {criteresFaibles(c, 2).map((cr) => (
                  <li key={cr.id}>
                    <span className="font-mono text-xs">{cr.id}</span>{' '}
                    {comp?.criteres.find((x) => x.id === cr.id)?.libelle}{' '}
                    <span className="texte-doux">
                      (
                      {cr.maitrise
                        ? `${Math.round(cr.maitrise.score * 100)} %`
                        : 'jamais travaillé'}
                      )
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex flex-wrap gap-2">
                <LienBouton to={`/qcm?competence=${c.id}`} taille="sm">
                  QCM {c.id}
                </LienBouton>
                <LienBouton to={`/glossaire?competence=${c.id}`} taille="sm" variante="secondaire">
                  Vocabulaire {c.id}
                </LienBouton>
              </div>
            </li>
          )
        })}
      </ol>
    </Carte>
  )
}

const RACCOURCIS = [
  { to: '/qcm', libelle: 'QCM', icone: ListChecks },
  { to: '/flashcards', libelle: 'Flashcards', icone: SquareStack },
  { to: '/glossaire', libelle: 'Glossaire', icone: BookOpen },
  { to: '/glossaire/jeux', libelle: 'Mini-jeux', icone: Gamepad2 },
  { to: '/erreurs', libelle: 'Mes erreurs', icone: TriangleAlert },
  { to: '/couverture', libelle: 'Couverture', icone: GaugeCircle },
]

export default function PageAccueil() {
  useTitre('')
  const tentatives = useTentatives()
  const cartes = useCartes()
  const maintenant = useMaintenant()
  const termes = useCollection('glossaire')
  const dateExamen = useParametre<string>(PARAMETRES.dateExamen, '')
  const objectif = useParametre<number>(PARAMETRES.objectifQuotidien, 20)
  const m = useMaitrise(tentatives)
  const jour = termeDuJour(termes)
  const dates = (tentatives ?? []).map((t) => t.date)
  const erreurs = tentatives
    ? [...dernieresTentatives(tentatives).values()].filter(
        (t) => t.module === 'qcm' && t.correct === false,
      ).length
    : 0
  const dues = cartes ? cartesDues(cartes, maintenant).length : 0
  const phases = [...new Set(MODULES.map((x) => x.phase))].filter((p) => p > PHASE_COURANTE).sort()
  const debutant = tentatives !== undefined && tentatives.length === 0

  return (
    <>
      <EnTetePage
        titre="Tableau de bord"
        description={`Ton entraînement au titre ${referentiel.meta.titre} (${referentiel.meta.codeTitre}, ${referentiel.meta.rncp.replace('RNCP', 'RNCP ')}), aligné sur les critères de performance du REAC.`}
      />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Indicateurs dates={dates} objectif={objectif} dateExamen={dateExamen} />
          {debutant && (
            <Carte className="space-y-2 border-marque-300 dark:border-marque-800">
              <h2 className="font-semibold">Par où commencer ?</h2>
              <p className="text-sm">
                Fais une première série de QCM : tes réponses alimentent les jauges, la carte des
                critères et ton plan de révision. Tout reste sur cet appareil.
              </p>
              <div className="flex flex-wrap gap-2">
                <LienBouton to="/qcm">Première série</LienBouton>
                <LienBouton to="/glossaire" variante="secondaire">
                  Explorer le glossaire
                </LienBouton>
              </div>
            </Carte>
          )}
          <AReviser dues={dues} erreurs={erreurs} />

          <section aria-labelledby="titre-jauges">
            <Carte className="space-y-4">
              <h2 id="titre-jauges" className="font-semibold">
                Maîtrise par compétence
              </h2>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {m.competences.map((c) => (
                  <li key={c.id}>
                    <Link
                      to={`/referentiel/${c.id}`}
                      className="flex flex-col items-center gap-1 rounded-xl p-2 text-center hover:bg-[var(--surface-relief)]"
                    >
                      <Jauge valeur={c.score} libelle={`Maîtrise ${c.id}`} />
                      <span className="font-mono text-sm font-semibold">{c.id}</span>
                      <span className="text-xs texte-doux">
                        {c.travailles}/{c.total} critères
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="text-xs texte-doux">
                Moyenne des critères de la compétence ; un critère jamais travaillé compte pour 0.
                Les résultats récents pèsent plus que les anciens.
              </p>
            </Carte>
          </section>

          <section aria-labelledby="titre-carte">
            <Carte className="space-y-3">
              <h2 id="titre-carte" className="font-semibold">
                Carte des critères de performance
              </h2>
              <CarteCriteres parCritere={m.parCritere} />
            </Carte>
          </section>

          <PlanRevision m={m} dateExamen={dateExamen} />
        </div>

        <aside className="space-y-5">
          {jour && (
            <Carte className="space-y-2">
              <p className="text-xs font-semibold tracking-wide uppercase texte-doux">
                Terme du jour
              </p>
              <Link
                to={`/glossaire/terme/${jour.id}`}
                className="text-lg font-semibold hover:underline"
              >
                {jour.terme}
              </Link>
              <p className="text-sm texte-doux">{resoudre(jour.definitionSimple)}</p>
            </Carte>
          )}
          <Carte>
            <h2 className="mb-3 font-semibold">Accès rapides</h2>
            <ul className="grid grid-cols-2 gap-2 text-sm">
              {RACCOURCIS.map(({ to, libelle, icone: Icone }) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="flex items-center gap-2 rounded-lg relief p-2 hover:underline"
                  >
                    <Icone aria-hidden className="size-4" />
                    {libelle}
                  </Link>
                </li>
              ))}
            </ul>
          </Carte>
          {phases.length > 0 && (
            <Carte>
              <h2 className="mb-3 font-semibold">Ce qui arrive</h2>
              <ol className="space-y-3 text-sm">
                {phases.map((p) => (
                  <li key={p}>
                    <p className="font-medium">Phase {p}</p>
                    <p className="texte-doux">
                      {MODULES.filter((x) => x.phase === p && !disponible(x))
                        .map((x) => x.libelle)
                        .join(' · ')}
                    </p>
                  </li>
                ))}
              </ol>
            </Carte>
          )}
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
