import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { RotateCcw, Timer } from 'lucide-react'
import { indexReglementaire } from '@/data'
import { texteReponseAttendue } from '@/engine/correction'
import { enregistrerTentative, noterCarte, suivreResultat } from '@/db/progression'
import { CANAUX, type Question } from '@/schemas/questions'
import { Avis } from '@/ui/Avis'
import { Bouton, LienBouton } from '@/ui/Bouton'
import { Carte } from '@/ui/Carte'
import { BarreProgression, Jauge } from '@/ui/Jauge'
import { CarteQuestion, type ResultatQuestion } from './CarteQuestion'
import { criteresDe, texteQ, type ModeQcm } from './outils'

async function consigner(r: ResultatQuestion, mode: ModeQcm) {
  const q = r.question
  await enregistrerTentative({
    itemId: q.id,
    module: 'qcm',
    correct: r.correction.correct,
    score: r.correction.score,
    criteres: criteresDe(q),
    competences: q.competences,
    dureeMs: r.dureeMs,
    details: { mode, type: q.type },
  })
  if (mode === 'srs') {
    const s = r.correction.score
    await noterCarte(q.id, 'question', r.correction.correct ? 4 : s >= 0.5 ? 3 : 1)
  } else {
    await suivreResultat(q.id, 'question', r.correction.correct)
  }
}

function formatChrono(s: number) {
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

function Chrono({ fin, onTermine }: { fin: number; onTermine: () => void }) {
  const [reste, setReste] = useState(() => Math.max(0, Math.round((fin - Date.now()) / 1000)))
  const termine = useRef(onTermine)
  useEffect(() => {
    termine.current = onTermine
  })
  useEffect(() => {
    const id = setInterval(() => {
      const r = Math.max(0, Math.round((fin - Date.now()) / 1000))
      setReste(r)
      if (r === 0) {
        clearInterval(id)
        termine.current()
      }
    }, 1000)
    return () => clearInterval(id)
  }, [fin])
  const alerte = reste <= 60
  const annonce = reste === 300 ? 'Plus que 5 minutes.' : reste === 60 ? 'Plus qu’une minute.' : ''
  return (
    <div className="flex items-center gap-2">
      <Timer aria-hidden className={alerte ? 'size-5 text-red-700' : 'size-5'} />
      <span
        role="timer"
        aria-label="Temps restant"
        className={`font-mono text-lg font-semibold ${alerte ? 'text-red-700 dark:text-red-400' : ''}`}
      >
        {formatChrono(reste)}
      </span>
      <span aria-live="assertive" className="sr-only">
        {annonce}
      </span>
    </div>
  )
}

function Bilan({
  resultats,
  total,
  tempsEcoule,
  onRecommencer,
}: {
  resultats: ResultatQuestion[]
  total: number
  tempsEcoule: boolean
  onRecommencer: () => void
}) {
  const score = resultats.reduce((s, r) => s + r.correction.score, 0) / Math.max(1, total)
  const justes = resultats.filter((r) => r.correction.correct).length
  const rates = resultats.filter((r) => !r.correction.correct)
  const parCompetence = new Map<string, { n: number; s: number }>()
  for (const r of resultats)
    for (const c of r.question.competences) {
      const a = parCompetence.get(c) ?? { n: 0, s: 0 }
      parCompetence.set(c, { n: a.n + 1, s: a.s + r.correction.score })
    }
  const titre = useRef<HTMLHeadingElement>(null)
  useEffect(() => titre.current?.focus(), [])

  return (
    <div className="space-y-5">
      <Carte className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Jauge valeur={score} libelle="Score de la série" taille={96} />
        <div className="space-y-1">
          <h2 ref={titre} tabIndex={-1} className="text-xl font-bold">
            {justes} / {total} questions réussies
          </h2>
          {tempsEcoule && (
            <p className="text-sm text-red-800 dark:text-red-300">
              Temps écoulé : {total - resultats.length} question(s) sans réponse.
            </p>
          )}
          <p className="text-sm texte-doux">
            Les questions ratées reviendront dans « Mes erreurs » et dans la révision espacée.
          </p>
        </div>
      </Carte>

      {parCompetence.size > 1 && (
        <Carte>
          <h2 className="mb-3 font-semibold">Par compétence</h2>
          <ul className="space-y-2">
            {[...parCompetence.entries()].sort().map(([c, v]) => (
              <li key={c} className="grid grid-cols-[4rem_1fr_3rem] items-center gap-3 text-sm">
                <Link to={`/referentiel/${c}`} className="font-mono font-semibold underline">
                  {c}
                </Link>
                <BarreProgression valeur={v.s / v.n} libelle={`Réussite ${c}`} />
                <span className="text-right">{Math.round((v.s / v.n) * 100)} %</span>
              </li>
            ))}
          </ul>
        </Carte>
      )}

      {rates.length > 0 && (
        <Carte>
          <h2 className="mb-3 font-semibold">À retravailler</h2>
          <ul className="space-y-3">
            {rates.map((r) => (
              <li key={r.question.id} className="rounded-xl relief p-3 text-sm">
                <p className="font-medium">{texteQ(r.question.enonce, r.question.variables)}</p>
                <p className="mt-1">
                  <span className="texte-doux">Réponse attendue : </span>
                  {texteReponseAttendue(r.question, indexReglementaire, (c) => CANAUX[c])}
                </p>
              </li>
            ))}
          </ul>
        </Carte>
      )}

      <div className="flex flex-wrap gap-2">
        <Bouton onClick={onRecommencer} icone={<RotateCcw aria-hidden className="size-4" />}>
          Nouvelle série
        </Bouton>
        {rates.length > 0 && (
          <LienBouton to="/qcm?mode=erreurs" variante="secondaire">
            Revoir mes erreurs
          </LienBouton>
        )}
        <LienBouton to="/" variante="secondaire">
          Tableau de bord
        </LienBouton>
      </div>
    </div>
  )
}

export function Session({
  questions,
  mode,
  dureeMin,
  onQuitter,
}: {
  questions: Question[]
  mode: ModeQcm
  dureeMin?: number
  onQuitter: () => void
}) {
  const [i, setI] = useState(0)
  const [resultats, setResultats] = useState<ResultatQuestion[]>([])
  const [fini, setFini] = useState(false)
  const [tempsEcoule, setTempsEcoule] = useState(false)
  const [fin] = useState(() => (dureeMin ? Date.now() + dureeMin * 60_000 : null))
  const q = questions[i]

  if (!questions.length) return <Avis genre="info">Aucune question ne correspond.</Avis>
  if (fini || !q)
    return (
      <Bilan
        resultats={resultats}
        total={questions.length}
        tempsEcoule={tempsEcoule}
        onRecommencer={onQuitter}
      />
    )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-48 flex-1 items-center gap-3">
          <BarreProgression valeur={i / questions.length} libelle="Avancement de la série" />
        </div>
        {fin && (
          <Chrono
            fin={fin}
            onTermine={() => {
              setTempsEcoule(true)
              setFini(true)
            }}
          />
        )}
        <Bouton
          variante="discret"
          taille="sm"
          onClick={() => (resultats.length ? setFini(true) : onQuitter())}
        >
          {resultats.length ? 'Terminer la série' : 'Quitter'}
        </Bouton>
      </div>
      <CarteQuestion
        key={q.id}
        q={q}
        numero={i + 1}
        total={questions.length}
        dernier={i + 1 >= questions.length}
        onValider={(r) => {
          setResultats((rs) => [...rs, r])
          void consigner(r, mode)
        }}
        onSuivant={() => (i + 1 >= questions.length ? setFini(true) : setI(i + 1))}
      />
    </div>
  )
}
