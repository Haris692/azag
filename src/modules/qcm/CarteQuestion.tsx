import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { indexReglementaire } from '@/data'
import {
  corriger,
  reponseComplete,
  reponseVide,
  type Correction,
  type Reponse,
} from '@/engine/correction'
import type { Question, SousQuestion } from '@/schemas/questions'
import { Avis } from '@/ui/Avis'
import { Badge, BadgeAVerifier } from '@/ui/Badge'
import { Bouton } from '@/ui/Bouton'
import { Carte } from '@/ui/Carte'
import { cn } from '@/ui/cn'
import { useGlossaire } from '../glossaire/outils'
import { LIBELLES_TYPES, citeValeurAVerifier, textesQuestion, texteQ } from './outils'
import { Saisie } from './Question'

function LiensGlossaire({ q }: { q: Question }) {
  const { parId, liens } = useGlossaire()
  const ids = [
    ...new Set([...q.glossaire, ...liens.trouver(textesQuestion(q).join(' '), 6, q.glossaire)]),
  ]
  const termes = ids.map((id) => parId.get(id)).filter((t) => t !== undefined)
  if (!termes.length) return null
  return (
    <div>
      <p className="mb-1 text-sm font-semibold">Revoir dans le glossaire</p>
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

function Explication({
  q,
  correction,
}: {
  q: Question | (SousQuestion & { id: string })
  correction: Correction
}) {
  return (
    <div className="space-y-2">
      <p>{texteQ(q.explication, q.variables)}</p>
      {q.type === 'calcul' && q.etapes.length > 0 && (
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {q.etapes.map((e, k) => (
            <li key={k}>{texteQ(e, q.variables)}</li>
          ))}
        </ol>
      )}
      {!correction.correct && correction.score > 0 && (
        <p className="text-sm texte-doux">
          Réponse partiellement juste : {Math.round(correction.score * 100)} % des points.
        </p>
      )}
    </div>
  )
}

export interface ResultatQuestion {
  question: Question
  reponse: Reponse
  correction: Correction
  dureeMs: number
}

/**
 * Une question : énoncé, saisie, validation, correction (explication, glossaire, critères).
 * `onValider` est appelé une fois à la validation ; `onSuivant` au clic sur « Suivant ».
 */
export function CarteQuestion({
  q,
  numero,
  total,
  onValider,
  onSuivant,
  dernier,
}: {
  q: Question
  numero?: number
  total?: number
  onValider: (r: ResultatQuestion) => void
  onSuivant: () => void
  dernier: boolean
}) {
  const [reponse, setReponse] = useState<Reponse>(() => reponseVide(q))
  const [correction, setCorrection] = useState<Correction | null>(null)
  const [debut] = useState(() => Date.now())
  const suivant = useRef<HTMLButtonElement>(null)
  const titre = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    titre.current?.focus()
  }, [])
  useEffect(() => {
    if (correction) suivant.current?.focus()
  }, [correction])

  const valider = () => {
    const c = corriger(q, reponse, indexReglementaire)
    setCorrection(c)
    onValider({ question: q, reponse, correction: c, dureeMs: Date.now() - debut })
  }

  const aVerifier = q.aVerifier || citeValeurAVerifier(q)

  return (
    <Carte className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {numero !== undefined && total !== undefined && (
          <span className="font-medium">
            Question {numero} / {total}
          </span>
        )}
        <Badge>{LIBELLES_TYPES[q.type]}</Badge>
        {q.competences.map((c) => (
          <Badge key={c} ton="marque">
            {c}
          </Badge>
        ))}
        <Badge>Niveau {q.niveau}</Badge>
        {aVerifier && (
          <BadgeAVerifier
            note={q.noteVerification ?? 'Une valeur réglementaire citée est à confirmer.'}
          />
        )}
      </div>

      {q.type === 'mini-cas' && (
        <div className="rounded-xl relief p-4">
          <p className="mb-1 text-sm font-semibold">Situation</p>
          <p className="whitespace-pre-line">{texteQ(q.contexte, q.variables)}</p>
        </div>
      )}

      <h2 ref={titre} tabIndex={-1} className="text-lg font-semibold whitespace-pre-line">
        {texteQ(q.enonce, q.variables)}
      </h2>

      {q.type === 'mini-cas' ? (
        <ol className="space-y-6">
          {q.questions.map((sq, k) => {
            const r = reponse.type === 'mini-cas' ? reponse.reponses[sq.id] : undefined
            if (!r) return null
            const sqv = { ...sq, variables: { ...q.variables, ...sq.variables } }
            const sc = correction ? corriger(sqv, r, indexReglementaire) : null
            return (
              <li
                key={sq.id}
                className="space-y-3 border-l-4 border-marque-200 pl-4 dark:border-marque-800"
              >
                <p className="font-medium">
                  {k + 1}. {texteQ(sq.enonce, sqv.variables)}
                </p>
                <Saisie
                  q={sqv}
                  reponse={r}
                  correction={sc}
                  onChange={(nr) =>
                    reponse.type === 'mini-cas' &&
                    setReponse({ type: 'mini-cas', reponses: { ...reponse.reponses, [sq.id]: nr } })
                  }
                />
                {sc && (
                  <div
                    className={cn(
                      'rounded-lg p-3 text-sm',
                      sc.correct
                        ? 'bg-green-50 dark:bg-green-950/40'
                        : 'bg-red-50 dark:bg-red-950/40',
                    )}
                  >
                    <Explication q={sqv} correction={sc} />
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      ) : (
        <Saisie q={q} reponse={reponse} onChange={setReponse} correction={correction} />
      )}

      <div aria-live="polite" className="space-y-4">
        {correction && (
          <>
            <Avis
              genre={
                correction.correct ? 'succes' : correction.score > 0 ? 'avertissement' : 'erreur'
              }
              titre={
                correction.correct
                  ? 'Bonne réponse'
                  : correction.score > 0
                    ? 'Réponse incomplète'
                    : 'Réponse fausse'
              }
            >
              {q.type === 'mini-cas' ? (
                <p>{texteQ(q.explication, q.variables)}</p>
              ) : (
                <Explication q={q} correction={correction} />
              )}
            </Avis>
            <LiensGlossaire q={q} />
            {q.criteres.length > 0 && (
              <p className="text-sm texte-doux">
                Critère{q.criteres.length > 1 ? 's' : ''} du REAC évalué
                {q.criteres.length > 1 ? 's' : ''} :{' '}
                {q.criteres.map((c, k) => (
                  <span key={c}>
                    {k > 0 && ', '}
                    <Link
                      to={`/referentiel/${c.split('.')[0] ?? ''}`}
                      className="font-mono underline"
                    >
                      {c}
                    </Link>
                  </span>
                ))}
              </p>
            )}
            {q.source && <p className="text-xs texte-doux">Source : {q.source.libelle}</p>}
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {!correction ? (
          <Bouton onClick={valider} disabled={!reponseComplete(q, reponse)}>
            Valider
          </Bouton>
        ) : (
          <Bouton
            ref={suivant}
            onClick={onSuivant}
            icone={<ArrowRight aria-hidden className="size-4" />}
          >
            {dernier ? 'Voir le bilan' : 'Question suivante'}
          </Bouton>
        )}
      </div>
    </Carte>
  )
}
