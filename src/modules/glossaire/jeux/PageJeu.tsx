import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowRight, Check, Delete, RotateCcw, X } from 'lucide-react'
import { PageIntrouvable } from '@/app/PagesSysteme'
import { useTitre } from '@/app/useTitre'
import { enregistrerTentative, suivreResultat } from '@/db/progression'
import { lire } from '@/lib/speech'
import type { Terme } from '@/schemas/glossaire'
import { Avis } from '@/ui/Avis'
import { Bouton, LienBouton } from '@/ui/Bouton'
import { Carte } from '@/ui/Carte'
import { EnTetePage } from '@/ui/EnTetePage'
import { BarreProgression } from '@/ui/Jauge'
import { cn } from '@/ui/cn'
import { resoudre, useGlossaire } from '../outils'
import {
  JEUX,
  genererChoix,
  genererConstruire,
  type JeuId,
  type MancheChoix,
  type MancheConstruire,
} from './generer'

interface Resultat {
  termeId: string
  correct: boolean
}

async function consigner(t: Terme | undefined, jeu: JeuId, correct: boolean) {
  if (!t) return
  await enregistrerTentative({
    itemId: t.id,
    module: 'glossaire',
    correct,
    score: correct ? 1 : 0,
    competences: t.competences,
    details: { jeu },
  })
  await suivreResultat(t.id, 'terme', correct)
}

function Bilan({ resultats, onRejouer }: { resultats: Resultat[]; onRejouer: () => void }) {
  const { parId } = useGlossaire()
  const justes = resultats.filter((r) => r.correct).length
  const rates = resultats.filter((r) => !r.correct)
  const titre = useRef<HTMLHeadingElement>(null)
  useEffect(() => titre.current?.focus(), [])
  return (
    <Carte className="space-y-4">
      <h2 ref={titre} tabIndex={-1} className="text-xl font-bold">
        {justes} / {resultats.length} bonnes réponses
      </h2>
      <BarreProgression
        valeur={resultats.length ? justes / resultats.length : 0}
        libelle="Score de la partie"
      />
      {rates.length > 0 ? (
        <div>
          <p className="mb-2 text-sm">
            Ces termes reviendront dans tes flashcards et ton carnet d’erreurs :
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {rates.map((r) => {
              const t = parId.get(r.termeId)
              return t ? (
                <li key={r.termeId}>
                  <Link
                    to={`/glossaire/terme/${t.id}`}
                    className="inline-block rounded-full relief px-3 py-1 text-sm hover:underline"
                  >
                    {t.terme}
                  </Link>
                </li>
              ) : null
            })}
          </ul>
        </div>
      ) : (
        <p>Sans faute, bravo !</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Bouton onClick={onRejouer} icone={<RotateCcw aria-hidden className="size-4" />}>
          Rejouer
        </Bouton>
        <LienBouton to="/glossaire/jeux" variante="secondaire">
          Autres jeux
        </LienBouton>
      </div>
    </Carte>
  )
}

function JeuChoix({
  manches,
  jeu,
  onFin,
}: {
  manches: MancheChoix[]
  jeu: JeuId
  onFin: (r: Resultat[]) => void
}) {
  const { parId } = useGlossaire()
  const [i, setI] = useState(0)
  const [choisi, setChoisi] = useState<string | null>(null)
  const [resultats, setResultats] = useState<Resultat[]>([])
  const suivant = useRef<HTMLButtonElement>(null)
  const m = manches[i]

  const repondre = (c: string) => {
    if (!m || choisi !== null) return
    const correct = c === m.bonne
    setChoisi(c)
    setResultats((r) => [...r, { termeId: m.termeId, correct }])
    void consigner(parId.get(m.termeId), jeu, correct)
  }
  const continuer = () => {
    if (i + 1 >= manches.length) onFin(resultats)
    else {
      setI(i + 1)
      setChoisi(null)
    }
  }

  useEffect(() => {
    if (choisi !== null) suivant.current?.focus()
  }, [choisi])

  useEffect(() => {
    const clavier = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return
      const n = Number(e.key)
      if (choisi === null && m && n >= 1 && n <= m.choix.length) {
        const c = m.choix[n - 1]
        if (c) repondre(c)
      }
    }
    window.addEventListener('keydown', clavier)
    return () => window.removeEventListener('keydown', clavier)
  })

  if (!m) return null
  return (
    <Carte className="space-y-4">
      <div className="flex items-center gap-3">
        <BarreProgression valeur={i / manches.length} libelle="Avancement de la partie" />
        <span className="shrink-0 text-sm texte-doux">
          {i + 1} / {manches.length}
        </span>
      </div>
      <p className="texte-doux">{m.consigne}</p>
      <p
        lang={m.langueEnonce}
        className={cn('font-semibold', m.enonce.length > 60 ? 'text-lg' : 'text-2xl')}
      >
        {m.enonce}
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {m.choix.map((c, k) => {
          const etat = choisi === null ? null : c === m.bonne ? 'bon' : c === choisi ? 'faux' : null
          return (
            <li key={c}>
              <button
                type="button"
                disabled={choisi !== null}
                onClick={() => repondre(c)}
                lang={m.langueEnonce === 'en' ? undefined : jeu === 'anglais' ? 'en' : undefined}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl border bordure p-3 text-left disabled:cursor-default',
                  choisi === null && 'hover:bg-[var(--surface-relief)]',
                  etat === 'bon' && 'border-green-600 bg-green-50 dark:bg-green-950/40',
                  etat === 'faux' && 'border-red-600 bg-red-50 dark:bg-red-950/40',
                )}
              >
                <kbd className="grid size-6 shrink-0 place-items-center rounded relief font-mono text-xs">
                  {k + 1}
                </kbd>
                <span className="flex-1">{c}</span>
                {etat === 'bon' && (
                  <Check aria-label="bonne réponse" className="size-5 text-green-700" />
                )}
                {etat === 'faux' && (
                  <X aria-label="ta réponse, fausse" className="size-5 text-red-700" />
                )}
              </button>
            </li>
          )
        })}
      </ul>
      <div aria-live="polite">
        {choisi !== null && (
          <div className="space-y-3">
            <Avis
              genre={choisi === m.bonne ? 'succes' : 'erreur'}
              titre={choisi === m.bonne ? 'Bonne réponse' : `Réponse : ${m.bonne}`}
            >
              <p>{m.explication}</p>
            </Avis>
            <Bouton
              ref={suivant}
              onClick={continuer}
              icone={<ArrowRight aria-hidden className="size-4" />}
            >
              {i + 1 >= manches.length ? 'Voir le bilan' : 'Suivant'}
            </Bouton>
          </div>
        )}
      </div>
    </Carte>
  )
}

function JeuConstruire({
  manches,
  onFin,
}: {
  manches: MancheConstruire[]
  onFin: (r: Resultat[]) => void
}) {
  const { parId } = useGlossaire()
  const [i, setI] = useState(0)
  const [pris, setPris] = useState<number[]>([])
  const [verifie, setVerifie] = useState<boolean | null>(null)
  const [resultats, setResultats] = useState<Resultat[]>([])
  const m = manches[i]
  if (!m) return null

  const mot = pris.map((k) => m.reserve[k]).join('')
  const verifier = () => {
    const correct = pris.map((k) => m.reserve[k]).join('|') === m.attendu.join('|')
    setVerifie(correct)
    setResultats((r) => [...r, { termeId: m.termeId, correct }])
    void consigner(parId.get(m.termeId), 'construire', correct)
  }
  const continuer = () => {
    if (i + 1 >= manches.length) onFin(resultats)
    else {
      setI(i + 1)
      setPris([])
      setVerifie(null)
    }
  }

  return (
    <Carte className="space-y-4">
      <div className="flex items-center gap-3">
        <BarreProgression valeur={i / manches.length} libelle="Avancement de la partie" />
        <span className="shrink-0 text-sm texte-doux">
          {i + 1} / {manches.length}
        </span>
      </div>
      <p className="texte-doux">Construis le mot qui signifie :</p>
      <p className="text-lg font-medium">{m.sens}</p>
      {m.indices.length > 0 && (
        <p className="text-sm texte-doux">Indices : {m.indices.join(' + ')}</p>
      )}

      <div
        aria-live="polite"
        className="flex min-h-14 flex-wrap items-center gap-1 rounded-xl border-2 border-dashed bordure p-3 font-mono text-xl"
      >
        {pris.length ? (
          <>
            <span className="sr-only">Mot construit : {mot}</span>
            {pris.map((k, n) => (
              <span
                key={n}
                aria-hidden
                className="rounded-md bg-marque-100 px-2 py-1 dark:bg-marque-900"
              >
                {m.reserve[k]}
              </span>
            ))}
          </>
        ) : (
          <span className="text-sm texte-doux">Clique sur les morceaux dans l’ordre.</span>
        )}
      </div>

      <div role="group" aria-label="Morceaux disponibles" className="flex flex-wrap gap-2">
        {m.reserve.map((morceau, k) => (
          <button
            key={k}
            type="button"
            disabled={pris.includes(k) || verifie !== null}
            onClick={() => setPris([...pris, k])}
            className="rounded-lg border bordure px-3 py-2 font-mono text-lg hover:bg-[var(--surface-relief)] disabled:opacity-40"
          >
            {morceau}
          </button>
        ))}
      </div>

      {verifie === null ? (
        <div className="flex flex-wrap gap-2">
          <Bouton onClick={verifier} disabled={!pris.length}>
            Vérifier
          </Bouton>
          <Bouton
            variante="secondaire"
            onClick={() => setPris(pris.slice(0, -1))}
            disabled={!pris.length}
            icone={<Delete aria-hidden className="size-4" />}
          >
            Retirer le dernier
          </Bouton>
        </div>
      ) : (
        <div className="space-y-3" aria-live="polite">
          <Avis
            genre={verifie ? 'succes' : 'erreur'}
            titre={verifie ? 'Bien construit !' : `Le mot était : ${m.mot}`}
          >
            <p className="font-mono">{m.attendu.join(' / ')}</p>
          </Avis>
          <Bouton onClick={continuer} icone={<ArrowRight aria-hidden className="size-4" />}>
            {i + 1 >= manches.length ? 'Voir le bilan' : 'Suivant'}
          </Bouton>
        </div>
      )}
    </Carte>
  )
}

export default function PageJeu() {
  const { jeu = '' } = useParams()
  const { termes } = useGlossaire()
  const [partie, setPartie] = useState(0)
  const [bilan, setBilan] = useState<Resultat[] | null>(null)
  const id = jeu in JEUX ? (jeu as JeuId) : null
  useTitre(id ? JEUX[id].titre : 'Jeu introuvable')

  const manches = useMemo(() => {
    if (!id) return null
    void partie
    return id === 'construire'
      ? { type: 'construire' as const, liste: genererConstruire(termes, Math.random, resoudre) }
      : { type: 'choix' as const, liste: genererChoix(id, termes, Math.random, resoudre) }
  }, [id, termes, partie])

  if (!id || !manches) return <PageIntrouvable />
  const rejouer = () => {
    setBilan(null)
    setPartie((p) => p + 1)
  }

  return (
    <>
      <EnTetePage
        surtitre={
          <Link to="/glossaire/jeux" className="hover:underline">
            Mini-jeux du glossaire
          </Link>
        }
        titre={JEUX[id].titre}
        description={JEUX[id].description}
      />
      <div className="max-w-3xl">
        {manches.liste.length < 4 ? (
          <Avis genre="info">Pas encore assez de termes pour ce jeu.</Avis>
        ) : bilan ? (
          <Bilan resultats={bilan} onRejouer={rejouer} />
        ) : manches.type === 'construire' ? (
          <JeuConstruire key={partie} manches={manches.liste} onFin={setBilan} />
        ) : (
          <JeuChoix key={partie} manches={manches.liste} jeu={id} onFin={setBilan} />
        )}
        {id === 'anglais' && !bilan && (
          <p className="mt-3 text-sm texte-doux">
            Astuce : sur la fiche de chaque terme, le bouton « Écouter en anglais » te fait entendre
            la prononciation.{' '}
            <button
              type="button"
              className="underline"
              onClick={() => void lire('Good morning, how can I help you?', { langue: 'en-GB' })}
            >
              Essayer
            </button>
          </p>
        )}
      </div>
    </>
  )
}
