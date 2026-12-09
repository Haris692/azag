import { Link, useParams } from 'react-router'
import { ArrowLeft, ArrowRight, CircleCheck, CircleDashed } from 'lucide-react'
import { useTitre } from '@/app/useTitre'
import { PageIntrouvable } from '@/app/PagesSysteme'
import { referentiel } from '@/data'
import { LIBELLES_RUBRIQUES, RUBRIQUES, taux, type Rubrique } from '@/engine/coverage'
import { pourcentage } from '@/lib/format'
import type { Competence } from '@/schemas/referentiel'
import { Badge } from '@/ui/Badge'
import { LienBouton } from '@/ui/Bouton'
import { Carte } from '@/ui/Carte'
import { EnTetePage } from '@/ui/EnTetePage'
import { BarreProgression } from '@/ui/Jauge'
import { useCouverture } from '../couverture/useCouverture'
import { BadgesEvaluation } from './communs'

function Criteres({ c, couverts }: { c: Competence; couverts: (id: string) => number }) {
  return (
    <section aria-labelledby="titre-criteres">
      <Carte className="space-y-3">
        <div>
          <h2 id="titre-criteres" className="text-lg font-semibold">
            Critères de performance
          </h2>
          <p className="text-sm texte-doux">
            Ce sur quoi tu es évalué. Les corrections de l’app reprennent ces critères (atteint,
            partiellement atteint, non atteint).
          </p>
        </div>
        <ol className="space-y-3">
          {c.criteres.map((cr) => (
            <li key={cr.id} className="rounded-xl relief p-3">
              <div className="flex items-start gap-3">
                <span className="font-mono text-xs font-semibold texte-doux">{cr.id}</span>
                <div className="flex-1 space-y-2">
                  <p className="font-medium">{cr.libelle}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {cr.re.grille ? (
                      <Badge ton="marque">Dans la grille de l’épreuve (RE)</Badge>
                    ) : (
                      <Badge ton="avertissement">Hors grille de la mise en situation</Badge>
                    )}
                    <IndicateurCouverture n={couverts(cr.id)} />
                  </div>
                  {cr.re.libelle && (
                    <p className="text-sm texte-doux">
                      <span className="font-medium">Libellé dans le RE :</span> {cr.re.libelle}
                    </p>
                  )}
                  {cr.re.remarque && <p className="text-sm texte-doux">{cr.re.remarque}</p>}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </Carte>
    </section>
  )
}

function IndicateurCouverture({ n }: { n: number }) {
  return n > 0 ? (
    <Badge ton="atteint">
      <CircleCheck aria-hidden className="size-3" />
      {n} exercice(s)
    </Badge>
  ) : (
    <Badge>
      <CircleDashed aria-hidden className="size-3" />
      pas encore d’exercice
    </Badge>
  )
}

function Liste({
  c,
  rubrique,
  couverts,
}: {
  c: Competence
  rubrique: Exclude<Rubrique, 'criteres'>
  couverts: (id: string) => number
}) {
  const els = c[rubrique]
  if (els.length === 0) return null
  return (
    <section aria-labelledby={`titre-${rubrique}`}>
      <Carte>
        <h2 id={`titre-${rubrique}`} className="mb-3 text-lg font-semibold">
          {LIBELLES_RUBRIQUES[rubrique]}{' '}
          <span className="text-sm font-normal texte-doux">({els.length})</span>
        </h2>
        <ul className="divide-y divide-[var(--bordure)]">
          {els.map((el) => (
            <li key={el.id} className="flex items-start gap-3 py-2 text-sm first:pt-0 last:pb-0">
              <span className="w-16 shrink-0 font-mono text-xs texte-doux">
                {el.id.split('.')[1]}
              </span>
              <span className="flex-1">{el.libelle}</span>
              {couverts(el.id) > 0 && (
                <CircleCheck
                  aria-label="couvert par au moins un exercice"
                  className="size-4 shrink-0 text-[var(--color-atteint)]"
                />
              )}
            </li>
          ))}
        </ul>
      </Carte>
    </section>
  )
}

export default function PageCompetence() {
  const { id } = useParams()
  const index = referentiel.competences.findIndex((c) => c.id === id)
  const c = referentiel.competences[index]
  useTitre(c ? `${c.id} · ${c.intitule}` : 'Compétence introuvable')
  const { etat } = useCouverture()
  if (!c) return <PageIntrouvable />

  const couverts = (elId: string) => etat?.couverture.parElement.get(elId)?.length ?? 0
  const cov = etat?.couverture.competences.find((x) => x.id === c.id)
  const precedente = referentiel.competences[index - 1]
  const suivante = referentiel.competences[index + 1]
  const activite = referentiel.activites.find((a) => a.id === c.activite)

  return (
    <>
      <nav aria-label="Fil d’Ariane" className="mb-3 text-sm">
        <Link
          to="/referentiel"
          className="inline-flex items-center gap-1 texte-doux hover:underline"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Référentiel
        </Link>
      </nav>
      <EnTetePage
        surtitre={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono font-semibold">{c.id}</span>
            {activite ? (
              <span>
                · Activité type {activite.numero} ({activite.ccp})
              </span>
            ) : (
              <span>· Compétence transversale</span>
            )}
          </span>
        }
        titre={c.intitule}
        actions={<BadgesEvaluation c={c} />}
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Carte className="space-y-3">
            <h2 className="text-lg font-semibold">Description</h2>
            <p className="whitespace-pre-line">{c.description}</p>
            {c.contexte && (
              <>
                <h3 className="font-semibold">Contexte d’exercice</h3>
                <p className="whitespace-pre-line texte-doux">{c.contexte}</p>
              </>
            )}
          </Carte>
          <Criteres c={c} couverts={couverts} />
          <Liste c={c} rubrique="sfTechniques" couverts={couverts} />
          <Liste c={c} rubrique="sfOrganisationnels" couverts={couverts} />
          <Liste c={c} rubrique="sfRelationnels" couverts={couverts} />
          <Liste c={c} rubrique="savoirs" couverts={couverts} />
        </div>
        <aside className="space-y-5">
          <Carte className="space-y-3">
            <h2 className="font-semibold">Couverture par l’app</h2>
            {cov ? (
              <>
                <p className="text-sm">
                  {cov.total.couverts} / {cov.total.total} éléments ({pourcentage(taux(cov.total))})
                </p>
                <ul className="space-y-2 text-sm">
                  {RUBRIQUES.map((r) => (
                    <li key={r} className="space-y-1">
                      <div className="flex justify-between gap-2">
                        <span className="texte-doux">{LIBELLES_RUBRIQUES[r]}</span>
                        <span>
                          {cov.rubriques[r].couverts}/{cov.rubriques[r].total}
                        </span>
                      </div>
                      <BarreProgression
                        valeur={taux(cov.rubriques[r])}
                        libelle={`${LIBELLES_RUBRIQUES[r]} couverts`}
                      />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm texte-doux">Calcul en cours…</p>
            )}
            <LienBouton to="/couverture" variante="secondaire" taille="sm">
              Voir toute la couverture
            </LienBouton>
          </Carte>
        </aside>
      </div>

      <nav aria-label="Compétences voisines" className="mt-8 flex flex-wrap justify-between gap-3">
        {precedente ? (
          <LienBouton
            to={`/referentiel/${precedente.id}`}
            variante="secondaire"
            icone={<ArrowLeft aria-hidden className="size-4" />}
          >
            {precedente.id}
          </LienBouton>
        ) : (
          <span />
        )}
        {suivante && (
          <LienBouton to={`/referentiel/${suivante.id}`} variante="secondaire">
            {suivante.id}
            <ArrowRight aria-hidden className="size-4" />
          </LienBouton>
        )}
      </nav>
    </>
  )
}
