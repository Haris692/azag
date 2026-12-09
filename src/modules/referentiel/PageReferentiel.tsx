import { Link, useSearchParams } from 'react-router'
import { ChevronRight, Clock, ExternalLink } from 'lucide-react'
import { useTitre } from '@/app/useTitre'
import { dateFr, duree } from '@/lib/format'
import { examen, referentiel } from '@/data'
import type { Competence } from '@/schemas/referentiel'
import { Avis } from '@/ui/Avis'
import { Badge } from '@/ui/Badge'
import { Carte } from '@/ui/Carte'
import { EnTetePage } from '@/ui/EnTetePage'
import { Onglets } from '@/ui/Onglets'
import { BadgesEvaluation } from './communs'

const nbSavoirs = (c: Competence) =>
  c.sfTechniques.length + c.sfOrganisationnels.length + c.sfRelationnels.length + c.savoirs.length

function CarteCompetence({ c }: { c: Competence }) {
  return (
    <li>
      <Link
        to={`/referentiel/${c.id}`}
        className="carte group flex h-full items-start gap-3 p-4 hover:border-marque-500"
      >
        <span className="rounded-lg bg-marque-100 px-2 py-1 font-mono text-sm font-bold text-marque-900 dark:bg-marque-900 dark:text-marque-100">
          {c.id}
        </span>
        <span className="flex-1 space-y-2">
          <span className="block font-medium">{c.intitule}</span>
          <span className="block text-xs texte-doux">
            {c.criteres.length} critère(s) de performance · {nbSavoirs(c)} savoir-faire et savoirs
          </span>
          <BadgesEvaluation c={c} />
        </span>
        <ChevronRight aria-hidden className="mt-1 size-4 texte-doux group-hover:text-marque-600" />
      </Link>
    </li>
  )
}

function OngletCompetences() {
  const transversales = referentiel.competences.filter((c) => c.type === 'transversale')
  return (
    <div className="space-y-8">
      {referentiel.activites.map((a) => (
        <section key={a.id} aria-labelledby={`act-${a.id}`} className="space-y-3">
          <div>
            <p className="text-sm font-semibold text-marque-700 dark:text-marque-300">
              Activité type {a.numero} · {a.ccp}
            </p>
            <h2 id={`act-${a.id}`} className="text-xl font-semibold">
              {a.intitule}
            </h2>
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer texte-doux">Description de l’activité</summary>
            <p className="mt-2 max-w-3xl whitespace-pre-line">{a.description}</p>
          </details>
          <ul className="grid gap-3 md:grid-cols-2">
            {referentiel.competences
              .filter((c) => a.competences.includes(c.id))
              .map((c) => (
                <CarteCompetence key={c.id} c={c} />
              ))}
          </ul>
        </section>
      ))}
      <section aria-labelledby="act-ct" className="space-y-3">
        <h2 id="act-ct" className="text-xl font-semibold">
          Compétences transversales
        </h2>
        <p className="text-sm texte-doux">
          Communes aux deux activités : elles sont évaluées à travers toutes les épreuves.
        </p>
        <ul className="grid gap-3 md:grid-cols-2">
          {transversales.map((c) => (
            <CarteCompetence key={c.id} c={c} />
          ))}
        </ul>
      </section>
    </div>
  )
}

function OngletMetier() {
  const { emploi } = referentiel
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Carte className="space-y-3 lg:col-span-2">
        <h2 className="text-lg font-semibold">Définition de l’emploi</h2>
        <p className="whitespace-pre-line">{emploi.definition}</p>
      </Carte>
      <div className="space-y-5">
        <Carte>
          <h2 className="mb-2 font-semibold">Secteurs d’activité</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {emploi.secteurs.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </Carte>
        <Carte>
          <h2 className="mb-2 font-semibold">Types d’emplois accessibles</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {emploi.typesEmplois.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </Carte>
      </div>
    </div>
  )
}

function OngletEpreuves() {
  return (
    <div className="space-y-5">
      <Avis genre="info">
        <p>{examen.mention}</p>
      </Avis>
      {examen.formats.map((f) => (
        <section key={f.id} aria-labelledby={`fmt-${f.id}`}>
          <Carte className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 id={`fmt-${f.id}`} className="text-lg font-semibold">
                  {f.libelle}
                </h2>
                <p className="text-sm texte-doux">{f.description}</p>
              </div>
              <Badge ton="marque">
                <Clock aria-hidden className="size-3" />
                {duree(f.dureeTotaleMin)} au total
              </Badge>
            </div>
            <ol className="space-y-3">
              {f.epreuves.map((e) => (
                <li key={e.id} className="rounded-xl relief p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{e.libelle}</p>
                    <span className="text-sm font-semibold">{duree(e.dureeMin)}</span>
                  </div>
                  <p className="mt-1 text-sm texte-doux">{e.description}</p>
                  {e.sousParties.length > 0 && (
                    <ul className="mt-2 space-y-1 text-sm">
                      {e.sousParties.map((s) => (
                        <li
                          key={s.id}
                          className="flex justify-between gap-3 border-l-2 border-marque-300 pl-3"
                        >
                          <span>
                            {s.libelle}
                            {s.description && (
                              <span className="block text-xs texte-doux">{s.description}</span>
                            )}
                          </span>
                          <span className="whitespace-nowrap">{duree(s.dureeMin)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {e.competencesEvaluees.length > 0 && (
                    <p className="mt-2 flex flex-wrap items-center gap-1 text-xs texte-doux">
                      Compétences évaluées :
                      {e.competencesEvaluees.map((id) => (
                        <Link
                          key={id}
                          to={`/referentiel/${id}`}
                          className="font-mono underline underline-offset-2"
                        >
                          {id}
                        </Link>
                      ))}
                    </p>
                  )}
                </li>
              ))}
            </ol>
            <p className="text-xs texte-doux">
              Source : {f.source.libelle}
              {f.source.page ? `, ${f.source.page}` : ''}
            </p>
          </Carte>
        </section>
      ))}
    </div>
  )
}

function OngletGlossaire() {
  return (
    <Carte>
      <p className="mb-4 text-sm texte-doux">
        Les définitions que le REAC donne lui-même (glossaire technique du document).
      </p>
      <dl className="divide-y divide-[var(--bordure)]">
        {referentiel.glossaireREAC.map((g) => (
          <div key={g.terme} className="py-3 first:pt-0 last:pb-0">
            <dt className="font-semibold">{g.terme}</dt>
            <dd className="mt-1 text-sm whitespace-pre-line">{g.definition}</dd>
          </div>
        ))}
      </dl>
    </Carte>
  )
}

function OngletSources() {
  const { meta } = referentiel
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Carte>
        <h2 className="mb-3 text-lg font-semibold">Versions de référence</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="texte-doux">Titre</dt>
          <dd>
            {meta.titre} ({meta.sigle}), niveau {meta.niveau}
          </dd>
          <dt className="texte-doux">Code</dt>
          <dd>
            {meta.codeTitre}, millésime {meta.millesime} · {meta.rncp} · ROME {meta.rome}
          </dd>
          <dt className="texte-doux">REAC</dt>
          <dd>
            version {meta.reac.version} du {dateFr(meta.reac.dateValidation)}
          </dd>
          <dt className="texte-doux">RE</dt>
          <dd>
            version {meta.re.version} du {dateFr(meta.re.dateValidation)}
          </dd>
          <dt className="texte-doux">Arrêté</dt>
          <dd>
            du {dateFr(meta.arrete)} (JO du {dateFr(meta.parutionJO)}), en vigueur le{' '}
            {dateFr(meta.dateEffet)}
          </dd>
        </dl>
        <p className="mt-4 text-xs texte-doux">
          Si ton centre de formation te transmet une autre version, c’est elle qui fait foi :
          signale-la pour mettre l’app à jour.
        </p>
      </Carte>
      <Carte>
        <h2 className="mb-3 text-lg font-semibold">Sources</h2>
        <ul className="space-y-2 text-sm">
          {meta.sources.map((s) => (
            <li key={s.url}>
              <a
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-2"
              >
                {s.libelle}
                <ExternalLink aria-hidden className="size-3" />
                <span className="sr-only">(nouvel onglet)</span>
              </a>
            </li>
          ))}
        </ul>
        {meta.remarques.length > 0 && (
          <>
            <h3 className="mt-4 mb-1 font-semibold">Remarques sur la transcription</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm texte-doux">
              {meta.remarques.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </>
        )}
      </Carte>
    </div>
  )
}

const ONGLETS = [
  { id: 'competences', libelle: 'Compétences', contenu: <OngletCompetences /> },
  { id: 'epreuves', libelle: 'Épreuves', contenu: <OngletEpreuves /> },
  { id: 'metier', libelle: 'Le métier', contenu: <OngletMetier /> },
  { id: 'glossaire', libelle: 'Glossaire du REAC', contenu: <OngletGlossaire /> },
  { id: 'sources', libelle: 'Versions et sources', contenu: <OngletSources /> },
]

export default function PageReferentiel() {
  useTitre('Référentiel')
  const [params, setParams] = useSearchParams()
  const actif = params.get('onglet') ?? 'competences'
  return (
    <>
      <EnTetePage
        titre="Référentiel du titre"
        surtitre={`REAC ${referentiel.meta.codeTitre} v${referentiel.meta.reac.version} · ${referentiel.meta.rncp.replace('RNCP', 'RNCP ')}`}
        description="La colonne vertébrale de l’app : chaque exercice est relié aux compétences et aux critères de performance ci-dessous."
      />
      <Onglets
        libelle="Rubriques du référentiel"
        onglets={ONGLETS}
        actif={actif}
        onChange={(id) => setParams({ onglet: id }, { replace: true })}
      />
    </>
  )
}
