import { useDeferredValue, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Gamepad2, Search, SquareStack, Sparkles } from 'lucide-react'
import { useTitre } from '@/app/useTitre'
import { referentiel } from '@/data'
import { useFavoris } from '@/db/progression'
import { initiale, pluriel } from '@/lib/texte'
import { CATEGORIES_GLOSSAIRE, type CategorieGlossaire, type Terme } from '@/schemas/glossaire'
import { Badge, BadgeAVerifier } from '@/ui/Badge'
import { LienBouton } from '@/ui/Bouton'
import { Carte } from '@/ui/Carte'
import { ChampSelect } from '@/ui/Champ'
import { EnTetePage } from '@/ui/EnTetePage'
import { BoutonFavori } from './BoutonFavori'
import { resoudre, termeDuJour, useGlossaire } from './outils'

function TermeDuJour({ t }: { t: Terme }) {
  return (
    <Carte className="flex flex-col gap-3 border-marque-300 sm:flex-row sm:items-center dark:border-marque-800">
      <Sparkles aria-hidden className="size-7 shrink-0 text-marque-700 dark:text-marque-300" />
      <div className="flex-1">
        <p className="text-xs font-semibold tracking-wide uppercase texte-doux">Terme du jour</p>
        <p className="text-lg font-semibold">
          {t.terme}
          {t.abreviation && (
            <span className="ml-2 font-mono text-sm texte-doux">{t.abreviation}</span>
          )}
        </p>
        <p className="text-sm texte-doux">{resoudre(t.definitionSimple)}</p>
      </div>
      <LienBouton to={`/glossaire/terme/${t.id}`} variante="secondaire" taille="sm">
        Voir la fiche
      </LienBouton>
    </Carte>
  )
}

function LigneTerme({ t, favori }: { t: Terme; favori: boolean }) {
  return (
    <li className="flex items-start gap-2 rounded-xl p-2 hover:bg-[var(--surface-relief)]">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link
            to={`/glossaire/terme/${t.id}`}
            className="font-medium underline-offset-2 hover:underline"
          >
            {t.terme}
          </Link>
          {t.abreviation && <span className="font-mono text-xs texte-doux">{t.abreviation}</span>}
          {t.anglais && (
            <Badge ton="info" title={`En anglais : ${t.anglais.terme}`}>
              EN
            </Badge>
          )}
          {t.aVerifier && <BadgeAVerifier note={t.noteVerification} />}
        </p>
        <p className="line-clamp-2 text-sm texte-doux">{resoudre(t.definitionSimple)}</p>
      </div>
      <BoutonFavori id={t.id} actif={favori} libelleTerme={t.terme} compact />
    </li>
  )
}

export default function PageGlossaire() {
  useTitre('Glossaire')
  const { termes, fuse } = useGlossaire()
  const favoris = useFavoris('terme')
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const recherche = useDeferredValue(q)
  const categorie = (params.get('categorie') ?? '') as CategorieGlossaire | ''
  const competence = params.get('competence') ?? ''
  const anglais = params.get('anglais') === '1'
  const seulementFavoris = params.get('favoris') === '1'

  const modifier = (cle: string, valeur: string) => {
    const p = new URLSearchParams(params)
    if (valeur) p.set(cle, valeur)
    else p.delete(cle)
    setParams(p, { replace: true })
  }

  const resultats = useMemo(() => {
    const base = recherche.trim() ? fuse.search(recherche.trim()).map((r) => r.item) : termes
    return base.filter(
      (t) =>
        (!categorie || t.categorie === categorie) &&
        (!competence || t.competences.includes(competence as Terme['competences'][number])) &&
        (!anglais || t.anglais) &&
        (!seulementFavoris || favoris.has(t.id)),
    )
  }, [recherche, fuse, termes, categorie, competence, anglais, seulementFavoris, favoris])

  const groupes = useMemo(() => {
    if (recherche.trim()) return null
    const m = new Map<string, Terme[]>()
    for (const t of resultats) {
      const l = initiale(t.terme)
      m.set(l, [...(m.get(l) ?? []), t])
    }
    return [...m.entries()].sort(([a], [b]) =>
      a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b),
    )
  }, [resultats, recherche])

  const jour = termeDuJour(termes)
  const nbAnglais = termes.filter((t) => t.anglais).length

  return (
    <>
      <EnTetePage
        titre="Glossaire"
        description={`${pluriel(termes.length, 'terme')} du secrétariat médical, dont ${nbAnglais} avec leur équivalent anglais. Recherche tolérante aux accents et aux fautes de frappe.`}
        actions={
          <>
            <LienBouton to="/glossaire/jeux" icone={<Gamepad2 aria-hidden className="size-4" />}>
              Mini-jeux
            </LienBouton>
            <LienBouton
              to="/flashcards?source=termes"
              variante="secondaire"
              icone={<SquareStack aria-hidden className="size-4" />}
            >
              Flashcards
            </LienBouton>
          </>
        }
      />
      <div className="space-y-5">
        {jour && <TermeDuJour t={jour} />}

        <Carte className="space-y-3">
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-3 left-3 size-4 texte-doux"
            />
            <label htmlFor="recherche-glossaire" className="sr-only">
              Rechercher un terme
            </label>
            <input
              id="recherche-glossaire"
              type="search"
              value={q}
              onChange={(e) => modifier('q', e.target.value)}
              placeholder="Rechercher : terme, sigle, synonyme, mot anglais…"
              className="h-10 w-full rounded-lg border bordure bg-[var(--surface-carte)] pr-3 pl-9 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <ChampSelect
              libelle="Catégorie"
              value={categorie}
              onChange={(e) => modifier('categorie', e.target.value)}
              options={[
                { valeur: '', libelle: 'Toutes' },
                ...Object.entries(CATEGORIES_GLOSSAIRE).map(([valeur, libelle]) => ({
                  valeur,
                  libelle,
                })),
              ]}
            />
            <ChampSelect
              libelle="Compétence"
              value={competence}
              onChange={(e) => modifier('competence', e.target.value)}
              options={[
                { valeur: '', libelle: 'Toutes' },
                ...referentiel.competences.map((c) => ({
                  valeur: c.id,
                  libelle: `${c.id} · ${c.intitule}`,
                })),
              ]}
            />
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <input
                type="checkbox"
                checked={anglais}
                onChange={(e) => modifier('anglais', e.target.checked ? '1' : '')}
                className="size-4 accent-marque-700"
              />
              Avec l’anglais
            </label>
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <input
                type="checkbox"
                checked={seulementFavoris}
                onChange={(e) => modifier('favoris', e.target.checked ? '1' : '')}
                className="size-4 accent-marque-700"
              />
              Mes favoris ({favoris.size})
            </label>
          </div>
        </Carte>

        <p role="status" className="text-sm texte-doux">
          {pluriel(resultats.length, 'résultat')}
        </p>

        {groupes ? (
          <>
            <nav aria-label="Index alphabétique" className="flex flex-wrap gap-1">
              {groupes.map(([l]) => (
                <button
                  key={l}
                  type="button"
                  onClick={() =>
                    document.getElementById(`lettre-${l}`)?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="grid size-8 place-items-center rounded-md relief font-mono text-sm font-semibold hover:underline"
                >
                  {l}
                </button>
              ))}
            </nav>
            {groupes.map(([l, liste]) => (
              <section key={l} aria-labelledby={`lettre-${l}`}>
                <h2
                  id={`lettre-${l}`}
                  tabIndex={-1}
                  className="mb-1 scroll-mt-20 text-lg font-bold"
                >
                  {l}
                </h2>
                <ul className="grid gap-1 md:grid-cols-2">
                  {liste.map((t) => (
                    <LigneTerme key={t.id} t={t} favori={favoris.has(t.id)} />
                  ))}
                </ul>
              </section>
            ))}
          </>
        ) : (
          <ul className="grid gap-1 md:grid-cols-2">
            {resultats.map((t) => (
              <LigneTerme key={t.id} t={t} favori={favoris.has(t.id)} />
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
