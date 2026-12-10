import { Link, useParams } from 'react-router'
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react'
import { PageIntrouvable } from '@/app/PagesSysteme'
import { useTitre } from '@/app/useTitre'
import { useFavoris } from '@/db/progression'
import { CATEGORIES_GLOSSAIRE, type Terme } from '@/schemas/glossaire'
import { Avis } from '@/ui/Avis'
import { BadgeAVerifier } from '@/ui/Badge'
import { BoutonEcouter } from '@/ui/BoutonEcouter'
import { LienBouton } from '@/ui/Bouton'
import { Carte } from '@/ui/Carte'
import { EnTetePage } from '@/ui/EnTetePage'
import { BoutonFavori } from './BoutonFavori'
import { resoudre, texteALire, useGlossaire } from './outils'

const NATURES = {
  prefixe: 'préfixe',
  racine: 'racine',
  suffixe: 'suffixe',
  'voyelle-de-liaison': 'voyelle de liaison',
} as const

function Decomposition({ t }: { t: Terme }) {
  if (!t.decomposition.length) return null
  return (
    <Carte className="space-y-3">
      <h2 className="font-semibold">Décomposition</h2>
      <p aria-hidden className="font-mono text-lg tracking-wide">
        {t.decomposition.map((d) => d.morceau).join(' / ')}
      </p>
      <ul className="flex flex-wrap gap-2">
        {t.decomposition.map((d, i) => (
          <li key={i} className="rounded-xl relief px-3 py-2">
            <p className="font-mono font-semibold">{d.morceau}</p>
            <p className="text-sm">{d.sens}</p>
            <p className="text-xs texte-doux">{NATURES[d.nature]}</p>
          </li>
        ))}
      </ul>
    </Carte>
  )
}

function ListeLiens({ titre, ids }: { titre: string; ids: string[] }) {
  const { parId } = useGlossaire()
  const termes = ids.map((id) => parId.get(id)).filter((t): t is Terme => Boolean(t))
  if (!termes.length) return null
  return (
    <div>
      <h3 className="mb-1 text-sm font-semibold">{titre}</h3>
      <ul className="flex flex-wrap gap-1.5">
        {termes.map((t) => (
          <li key={t.id}>
            <Link
              to={`/glossaire/terme/${t.id}`}
              className="inline-block rounded-full relief px-3 py-1 text-sm hover:underline"
            >
              {t.terme}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function PageTerme() {
  const { id = '' } = useParams()
  const { termes, parId, liens } = useGlossaire()
  const favoris = useFavoris('terme')
  const t = parId.get(id)
  useTitre(t ? t.terme : 'Terme introuvable')
  if (!t) return <PageIntrouvable />

  const i = termes.findIndex((x) => x.id === t.id)
  const precedent = termes[i - 1]
  const suivant = termes[i + 1]
  const cites = liens.trouver([t.definitionSimple, t.definitionExamen, t.exemple].join(' '), 6, [
    t.id,
    ...t.lies,
  ])

  return (
    <>
      <EnTetePage
        surtitre={
          <Link to={`/glossaire?categorie=${t.categorie}`} className="hover:underline">
            {CATEGORIES_GLOSSAIRE[t.categorie]}
          </Link>
        }
        titre={t.terme}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {t.abreviation && <span className="font-mono">{t.abreviation}</span>}
            {t.synonymes.length > 0 && <span>Aussi : {t.synonymes.join(', ')}</span>}
            {t.aVerifier && <BadgeAVerifier note={t.noteVerification} />}
          </span>
        }
        actions={
          <>
            <BoutonEcouter texte={texteALire(t)} />
            <BoutonFavori id={t.id} actif={favoris.has(t.id)} libelleTerme={t.terme} />
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Carte className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold tracking-wide uppercase texte-doux">En clair</h2>
              <p className="text-lg">{resoudre(t.definitionSimple)}</p>
            </div>
            <div>
              <h2 className="text-sm font-semibold tracking-wide uppercase texte-doux">
                Pour l’examen
              </h2>
              <p>{resoudre(t.definitionExamen)}</p>
            </div>
            <div className="rounded-xl relief p-3">
              <h2 className="text-sm font-semibold">En situation</h2>
              <p className="text-sm">{resoudre(t.exemple)}</p>
            </div>
          </Carte>
          <Decomposition t={t} />
          {t.pieges.length > 0 && (
            <Avis genre="avertissement" titre="Pièges à éviter">
              <ul className="list-disc space-y-1 pl-5">
                {t.pieges.map((p, k) => (
                  <li key={k}>{resoudre(p)}</li>
                ))}
              </ul>
            </Avis>
          )}
          {t.aVerifier && t.noteVerification && (
            <Avis genre="avertissement" titre="À vérifier avec ta formatrice">
              <p>{t.noteVerification}</p>
            </Avis>
          )}
        </div>

        <aside className="space-y-5">
          {t.anglais && (
            <Carte className="space-y-2">
              <h2 className="font-semibold">En anglais</h2>
              <p lang="en" className="text-lg font-medium">
                {t.anglais.terme}
              </p>
              {t.anglais.exemple && (
                <p lang="en" className="text-sm italic texte-doux">
                  {t.anglais.exemple}
                </p>
              )}
              <BoutonEcouter
                texte={[t.anglais.terme, t.anglais.exemple].filter(Boolean).join('. ')}
                langue="en-GB"
                libelle="Écouter en anglais"
              />
            </Carte>
          )}
          <Carte className="space-y-4">
            <ListeLiens titre="Termes liés" ids={t.lies} />
            <ListeLiens titre="Cités dans la fiche" ids={cites} />
            <div>
              <h3 className="mb-1 text-sm font-semibold">Compétences du REAC</h3>
              <ul className="flex flex-wrap gap-1.5">
                {t.competences.map((c) => (
                  <li key={c}>
                    <Link
                      to={`/referentiel/${c}`}
                      className="rounded-md relief px-2 py-0.5 font-mono text-xs font-semibold hover:underline"
                    >
                      {c}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            {t.source && (
              <p className="text-xs texte-doux">
                Source :{' '}
                {t.source.url ? (
                  <a
                    href={t.source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 underline"
                  >
                    {t.source.libelle}
                    <ExternalLink aria-hidden className="size-3" />
                  </a>
                ) : (
                  t.source.libelle
                )}
              </p>
            )}
          </Carte>
        </aside>
      </div>

      <nav aria-label="Termes voisins" className="mt-6 flex flex-wrap justify-between gap-2">
        {precedent ? (
          <LienBouton
            to={`/glossaire/terme/${precedent.id}`}
            variante="discret"
            icone={<ArrowLeft aria-hidden className="size-4" />}
          >
            {precedent.terme}
          </LienBouton>
        ) : (
          <span />
        )}
        {suivant && (
          <LienBouton to={`/glossaire/terme/${suivant.id}`} variante="discret">
            {suivant.terme}
            <ArrowRight aria-hidden className="size-4" />
          </LienBouton>
        )}
      </nav>
    </>
  )
}
