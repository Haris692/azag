import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { RotateCcw } from 'lucide-react'
import { useTitre } from '@/app/useTitre'
import { useCollection } from '@/content/useContenu'
import { indexReglementaire } from '@/data'
import { enregistrerTentative, idContenuCarte, noterCarte, useCartes } from '@/db/progression'
import { texteReponseAttendue } from '@/engine/correction'
import {
  REPONSES_SRS,
  TAILLE_SESSION,
  cartesDues,
  composerSession,
  joursAvantEcheance,
  prochaineEcheance,
  type Qualite,
} from '@/engine/srs'
import { melanger, pluriel } from '@/lib/texte'
import { useMaintenant } from '@/lib/temps'
import { CATEGORIES_GLOSSAIRE, type Terme } from '@/schemas/glossaire'
import { CANAUX, type Question } from '@/schemas/questions'
import { Avis } from '@/ui/Avis'
import { BoutonEcouter } from '@/ui/BoutonEcouter'
import { Bouton, LienBouton } from '@/ui/Bouton'
import { Carte } from '@/ui/Carte'
import { ChampSelect } from '@/ui/Champ'
import { EnTetePage } from '@/ui/EnTetePage'
import { BarreProgression } from '@/ui/Jauge'
import { cn } from '@/ui/cn'
import { resoudre, texteALire } from '../glossaire/outils'
import { texteQ } from '../qcm/outils'

type Source = 'tout' | 'termes' | 'questions'

type Fiche =
  { type: 'terme'; id: string; terme: Terme } | { type: 'question'; id: string; question: Question }

function Recto({ f }: { f: Fiche }) {
  if (f.type === 'terme') {
    const t = f.terme
    return (
      <div className="space-y-2 text-center">
        <p className="text-xs font-semibold tracking-wide uppercase texte-doux">
          {CATEGORIES_GLOSSAIRE[t.categorie]}
        </p>
        <p className="text-3xl font-bold">{t.terme}</p>
        {t.abreviation && <p className="font-mono text-lg texte-doux">{t.abreviation}</p>}
        <p className="text-sm texte-doux">Que signifie ce terme ?</p>
      </div>
    )
  }
  const q = f.question
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold tracking-wide uppercase texte-doux">
        Question ratée · {q.competences.join(', ')}
      </p>
      {q.type === 'mini-cas' && (
        <p className="text-sm texte-doux">{texteQ(q.contexte, q.variables)}</p>
      )}
      <p className="text-lg font-semibold">{texteQ(q.enonce, q.variables)}</p>
      {q.type === 'canal' && (
        <p className="text-sm">Information : {texteQ(q.information, q.variables)}</p>
      )}
      {(q.type === 'choix-unique' || q.type === 'choix-multiple') && (
        <ul className="list-disc pl-5 text-sm">
          {q.choix.map((c) => (
            <li key={c.id}>{texteQ(c.texte, q.variables)}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Verso({ f }: { f: Fiche }) {
  if (f.type === 'terme') {
    const t = f.terme
    return (
      <div className="space-y-3">
        <p className="text-lg">{resoudre(t.definitionSimple)}</p>
        {t.decomposition.length > 0 && (
          <p className="font-mono texte-doux">
            {t.decomposition.map((d) => `${d.morceau} (${d.sens})`).join(' + ')}
          </p>
        )}
        {t.anglais && (
          <p lang="en" className="text-sm">
            <span className="texte-doux" lang="fr">
              En anglais :{' '}
            </span>
            {t.anglais.terme}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <BoutonEcouter texte={texteALire(t)} />
          <Link to={`/glossaire/terme/${t.id}`} className="self-center text-sm underline">
            Fiche complète
          </Link>
        </div>
      </div>
    )
  }
  const q = f.question
  return (
    <div className="space-y-2">
      <p className="font-semibold text-green-800 dark:text-green-300">
        {texteReponseAttendue(q, indexReglementaire, (c) => CANAUX[c])}
      </p>
      <p className="text-sm">{texteQ(q.explication, q.variables)}</p>
    </div>
  )
}

const SEUIL_SWIPE = 90

function Revision({ fiches, onFin }: { fiches: Fiche[]; onFin: (n: number) => void }) {
  const [file, setFile] = useState(fiches)
  const [retournee, setRetournee] = useState(false)
  const [faites, setFaites] = useState(0)
  const [remises, setRemises] = useState<Set<string>>(() => new Set())
  const [dx, setDx] = useState(0)
  const depart = useRef<number | null>(null)
  const zone = useRef<HTMLDivElement>(null)
  const f = file[0]

  const noterFiche = (q: Qualite) => {
    if (!f) return
    void noterCarte(f.id, f.type, q)
    const competences = f.type === 'terme' ? f.terme.competences : f.question.competences
    void enregistrerTentative({
      itemId: f.id,
      module: 'flashcards',
      correct: q >= 3,
      score: q >= 4 ? 1 : q === 3 ? 0.6 : 0,
      competences,
      details: { qualite: q, type: f.type },
    })
    let reste = file.slice(1)
    // une carte ratée revient une fois en fin de session
    if (q < 3 && !remises.has(f.id)) {
      reste = [...reste, f]
      setRemises(new Set(remises).add(f.id))
    }
    setFaites(faites + 1)
    setRetournee(false)
    setDx(0)
    if (!reste.length) onFin(faites + 1)
    setFile(reste)
    zone.current?.focus()
  }

  useEffect(() => {
    const clavier = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('button, a, input, select') &&
        e.key !== ' '
      )
        return
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        setRetournee((r) => !r)
        return
      }
      const r = REPONSES_SRS.find((x) => x.touche === e.key)
      if (r && retournee) noterFiche(r.qualite)
    }
    window.addEventListener('keydown', clavier)
    return () => window.removeEventListener('keydown', clavier)
  })

  if (!f) return null

  const glisser = {
    onPointerDown: (e: PointerEvent) => {
      if (!retournee || e.pointerType === 'mouse') return
      depart.current = e.clientX
    },
    onPointerMove: (e: PointerEvent) => {
      if (depart.current !== null) setDx(e.clientX - depart.current)
    },
    onPointerUp: () => {
      if (depart.current === null) return
      depart.current = null
      if (dx > SEUIL_SWIPE) noterFiche(4)
      else if (dx < -SEUIL_SWIPE) noterFiche(1)
      else setDx(0)
    },
    onPointerCancel: () => {
      depart.current = null
      setDx(0)
    },
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3">
        <BarreProgression
          valeur={faites / (faites + file.length)}
          libelle="Avancement de la session"
        />
        <span className="shrink-0 text-sm texte-doux">
          {pluriel(file.length, 'carte restante', 'cartes restantes')}
        </span>
      </div>
      <div
        ref={zone}
        tabIndex={-1}
        {...glisser}
        style={{
          transform: dx ? `translateX(${dx}px) rotate(${dx / 30}deg)` : undefined,
          touchAction: retournee ? 'pan-y' : undefined,
        }}
        className={cn(
          'carte min-h-72 p-6 transition-transform select-none',
          dx > SEUIL_SWIPE && 'border-green-600',
          dx < -SEUIL_SWIPE && 'border-red-600',
        )}
      >
        <Recto f={f} />
        {retournee && (
          <div className="mt-5 border-t bordure pt-5" aria-live="polite">
            <Verso f={f} />
          </div>
        )}
      </div>
      {!retournee ? (
        <Bouton taille="lg" className="w-full" onClick={() => setRetournee(true)}>
          Afficher la réponse{' '}
          <kbd className="ml-2 rounded relief px-1.5 font-mono text-xs text-[var(--texte)]">
            Espace
          </kbd>
        </Bouton>
      ) : (
        <>
          <div
            role="group"
            aria-label="Comment as-tu répondu ?"
            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          >
            {REPONSES_SRS.map((r) => (
              <Bouton
                key={r.qualite}
                variante={r.qualite === 1 ? 'danger' : 'secondaire'}
                onClick={() => noterFiche(r.qualite)}
              >
                {r.libelle}
                <kbd className="rounded relief px-1.5 font-mono text-xs text-[var(--texte)]">
                  {r.touche}
                </kbd>
              </Bouton>
            ))}
          </div>
          <p className="text-center text-xs texte-doux">
            Sur mobile : glisse la carte à droite (« Bien ») ou à gauche (« À revoir »).
          </p>
        </>
      )}
    </div>
  )
}

export default function PageFlashcards() {
  useTitre('Flashcards')
  const termes = useCollection('glossaire')
  const questions = useCollection('questions')
  const cartes = useCartes()
  const maintenant = useMaintenant()
  const [params] = useSearchParams()
  const [source, setSource] = useState<Source>(() => {
    const s = params.get('source')
    return s === 'termes' || s === 'questions' ? s : 'tout'
  })
  const [categorie, setCategorie] = useState('')
  const [taille, setTaille] = useState<number>(TAILLE_SESSION.defaut)
  const [session, setSession] = useState<Fiche[] | null>(null)
  const [bilan, setBilan] = useState<number | null>(null)

  const parId = useMemo(
    () => ({
      termes: new Map(termes.map((t) => [t.id, t])),
      questions: new Map(questions.map((q) => [q.id, q])),
    }),
    [termes, questions],
  )

  if (!cartes) return null
  const versFiche = (carteId: string, type: 'terme' | 'question'): Fiche | null => {
    const id = idContenuCarte(carteId)
    if (type === 'terme') {
      const t = parId.termes.get(id)
      return t ? { type, id, terme: t } : null
    }
    const q = parId.questions.get(id)
    return q ? { type, id, question: q } : null
  }
  const dues = cartesDues(cartes, maintenant)
    .filter(
      (c) =>
        source === 'tout' || (source === 'termes' ? c.type === 'terme' : c.type === 'question'),
    )
    .map((c) => versFiche(c.id, c.type))
    .filter((f): f is Fiche => f !== null)
  const suivies = new Set(cartes.map((c) => c.id))
  const nouvelles: Fiche[] =
    source === 'questions'
      ? []
      : termes
          .filter((t) => !suivies.has(`terme:${t.id}`) && (!categorie || t.categorie === categorie))
          .map((t) => ({ type: 'terme', id: t.id, terme: t }))
  const prochaine = prochaineEcheance(cartes.filter((c) => c.echeance > maintenant))

  const demarrer = () => {
    setBilan(null)
    setSession(composerSession(dues, melanger(nouvelles), taille))
  }

  return (
    <>
      <EnTetePage
        titre="Flashcards"
        description="Révision espacée (algorithme SM-2) : chaque carte revient juste avant que tu l’oublies. Sessions courtes de 10 à 20 cartes."
      />
      {session && bilan === null ? (
        <Revision fiches={session} onFin={setBilan} />
      ) : (
        <div className="max-w-2xl space-y-4">
          {bilan !== null && (
            <Avis genre="succes" titre="Session terminée">
              <p>
                {pluriel(bilan, 'carte révisée', 'cartes révisées')}. Les cartes difficiles
                reviendront plus tôt.
              </p>
            </Avis>
          )}
          <Carte className="space-y-4">
            <p className="text-lg font-semibold">
              {dues.length
                ? `${pluriel(dues.length, 'carte')} à réviser aujourd’hui`
                : 'Aucune carte en retard'}
            </p>
            {!dues.length && prochaine && (
              <p className="text-sm texte-doux">
                Prochaine révision dans {pluriel(joursAvantEcheance(prochaine, maintenant), 'jour')}
                . Tu peux découvrir de nouveaux termes en attendant.
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <ChampSelect
                libelle="Cartes"
                value={source}
                onChange={(e) => setSource(e.target.value as Source)}
                options={[
                  { valeur: 'tout', libelle: 'Termes et questions ratées' },
                  { valeur: 'termes', libelle: 'Termes du glossaire' },
                  { valeur: 'questions', libelle: 'Questions ratées' },
                ]}
              />
              {source !== 'questions' && (
                <ChampSelect
                  libelle="Nouveaux termes : catégorie"
                  value={categorie}
                  onChange={(e) => setCategorie(e.target.value)}
                  options={[
                    { valeur: '', libelle: 'Toutes' },
                    ...Object.entries(CATEGORIES_GLOSSAIRE).map(([valeur, libelle]) => ({
                      valeur,
                      libelle,
                    })),
                  ]}
                />
              )}
            </div>
            <div className="space-y-1">
              <label htmlFor="taille-session" className="block text-sm font-medium">
                Taille de la session : {taille} cartes
              </label>
              <input
                id="taille-session"
                type="range"
                min={TAILLE_SESSION.min}
                max={TAILLE_SESSION.max}
                value={taille}
                onChange={(e) => setTaille(Number(e.target.value))}
                className="w-full accent-marque-700"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Bouton
                onClick={demarrer}
                disabled={!dues.length && !nouvelles.length}
                icone={bilan !== null ? <RotateCcw aria-hidden className="size-4" /> : undefined}
              >
                {bilan !== null ? 'Nouvelle session' : 'Commencer'}
              </Bouton>
              <LienBouton to="/qcm?mode=srs" variante="secondaire">
                Révision espacée en QCM
              </LienBouton>
            </div>
            <p className="text-sm texte-doux">
              {pluriel(dues.length, 'carte due', 'cartes dues')} ·{' '}
              {pluriel(nouvelles.length, 'nouveau terme', 'nouveaux termes')} disponibles
            </p>
          </Carte>
        </div>
      )}
    </>
  )
}
