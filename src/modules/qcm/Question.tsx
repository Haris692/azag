/**
 * Affichage et saisie d'une question (tous types), puis correction en place.
 */
import { useId, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Check, X } from 'lucide-react'
import type { Correction, Reponse } from '@/engine/correction'
import { formaterResultat } from '@/engine/correction'
import { melanger } from '@/lib/texte'
import { CANAUX, type Canal, type Question, type SousQuestion } from '@/schemas/questions'
import { cn } from '@/ui/cn'
import { texteQ } from './outils'

type Q = Question | (SousQuestion & { id: string })

const classeOption = (etat: 'bon' | 'faux' | 'manque' | null, actif: boolean) =>
  cn(
    'flex w-full items-start gap-3 rounded-xl border p-3 text-left',
    etat === null &&
      (actif
        ? 'border-marque-600 bg-marque-50 dark:bg-marque-950/50'
        : 'bordure hover:bg-[var(--surface-relief)]'),
    etat === 'bon' && 'border-green-600 bg-green-50 dark:bg-green-950/40',
    etat === 'faux' && 'border-red-600 bg-red-50 dark:bg-red-950/40',
    etat === 'manque' && 'border-dashed border-green-600',
  )

function Marque({ etat }: { etat: 'bon' | 'faux' | 'manque' | null }) {
  if (etat === 'bon')
    return <Check aria-label="juste" className="mt-0.5 size-5 shrink-0 text-green-700" />
  if (etat === 'faux')
    return <X aria-label="faux" className="mt-0.5 size-5 shrink-0 text-red-700" />
  if (etat === 'manque')
    return <span className="text-xs font-medium text-green-800 dark:text-green-300">à cocher</span>
  return null
}

interface PropsSaisie<R extends Reponse> {
  q: Q
  reponse: R
  onChange: (r: R) => void
  correction: Correction | null
}

function ChoixUnique({
  q,
  reponse,
  onChange,
  correction,
}: PropsSaisie<Extract<Reponse, { type: 'choix-unique' }>>) {
  const nom = useId()
  if (q.type !== 'choix-unique') return null
  const v = (id: string) => texteQ(q.choix.find((c) => c.id === id)?.texte ?? '', q.variables)
  return (
    <fieldset className="space-y-2">
      <legend className="sr-only">Choisis une réponse</legend>
      {q.choix.map((c) => {
        const etat = correction
          ? c.id === q.reponse
            ? 'bon'
            : c.id === reponse.choix
              ? 'faux'
              : null
          : null
        return (
          <label key={c.id} className={classeOption(etat, reponse.choix === c.id)}>
            <input
              type="radio"
              name={nom}
              className="mt-1 size-4 accent-marque-700"
              checked={reponse.choix === c.id}
              disabled={Boolean(correction)}
              onChange={() => onChange({ type: 'choix-unique', choix: c.id })}
            />
            <span className="flex-1">{v(c.id)}</span>
            <Marque etat={etat} />
          </label>
        )
      })}
    </fieldset>
  )
}

function ChoixMultiple({
  q,
  reponse,
  onChange,
  correction,
}: PropsSaisie<Extract<Reponse, { type: 'choix-multiple' }>>) {
  if (q.type !== 'choix-multiple') return null
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm texte-doux">Plusieurs réponses possibles.</legend>
      {q.choix.map((c) => {
        const coche = reponse.choix.includes(c.id)
        const attendu = q.reponses.includes(c.id)
        const etat = correction
          ? attendu && coche
            ? 'bon'
            : !attendu && coche
              ? 'faux'
              : attendu
                ? 'manque'
                : null
          : null
        return (
          <label key={c.id} className={classeOption(etat, coche)}>
            <input
              type="checkbox"
              className="mt-1 size-4 accent-marque-700"
              checked={coche}
              disabled={Boolean(correction)}
              onChange={(e) =>
                onChange({
                  type: 'choix-multiple',
                  choix: e.target.checked
                    ? [...reponse.choix, c.id]
                    : reponse.choix.filter((x) => x !== c.id),
                })
              }
            />
            <span className="flex-1">{texteQ(c.texte, q.variables)}</span>
            <Marque etat={etat} />
          </label>
        )
      })}
    </fieldset>
  )
}

function VraiFaux({
  q,
  reponse,
  onChange,
  correction,
}: PropsSaisie<Extract<Reponse, { type: 'vrai-faux' }>>) {
  const nom = useId()
  if (q.type !== 'vrai-faux') return null
  return (
    <fieldset className="grid grid-cols-2 gap-2">
      <legend className="sr-only">Vrai ou faux</legend>
      {[true, false].map((val) => {
        const etat = correction
          ? val === q.reponse
            ? 'bon'
            : val === reponse.valeur
              ? 'faux'
              : null
          : null
        return (
          <label key={String(val)} className={classeOption(etat, reponse.valeur === val)}>
            <input
              type="radio"
              name={nom}
              className="mt-1 size-4 accent-marque-700"
              checked={reponse.valeur === val}
              disabled={Boolean(correction)}
              onChange={() => onChange({ type: 'vrai-faux', valeur: val })}
            />
            <span className="flex-1 font-medium">{val ? 'Vrai' : 'Faux'}</span>
            <Marque etat={etat} />
          </label>
        )
      })}
    </fieldset>
  )
}

function Appariement({
  q,
  reponse,
  onChange,
  correction,
}: PropsSaisie<Extract<Reponse, { type: 'appariement' }>>) {
  const droites = useMemo(
    () => (q.type === 'appariement' ? melanger(q.paires.map((p) => p.droite)) : []),
    [q],
  )
  const id = useId()
  if (q.type !== 'appariement') return null
  return (
    <div className="space-y-2">
      <p className="text-sm texte-doux">Associe chaque élément de gauche à son correspondant.</p>
      {q.paires.map((p, k) => {
        const ok = correction?.details[p.gauche]
        return (
          <div
            key={p.gauche}
            className={cn(
              'grid gap-2 rounded-xl border p-3 sm:grid-cols-2 sm:items-center',
              correction ? (ok ? 'border-green-600' : 'border-red-600') : 'bordure',
            )}
          >
            <label htmlFor={`${id}-${k}`} className="font-medium">
              {texteQ(p.gauche, q.variables)}
            </label>
            <div className="space-y-1">
              <select
                id={`${id}-${k}`}
                value={reponse.paires[p.gauche] ?? ''}
                disabled={Boolean(correction)}
                onChange={(e) =>
                  onChange({
                    type: 'appariement',
                    paires: { ...reponse.paires, [p.gauche]: e.target.value },
                  })
                }
                className="h-10 w-full rounded-lg border bordure bg-[var(--surface-carte)] px-2 text-sm"
              >
                <option value="">— Choisir —</option>
                {droites.map((d) => (
                  <option key={d} value={d}>
                    {texteQ(d, q.variables)}
                  </option>
                ))}
              </select>
              {correction && !ok && (
                <p className="text-sm text-green-800 dark:text-green-300">
                  Attendu : {texteQ(p.droite, q.variables)}
                </p>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function TexteATrous({
  q,
  reponse,
  onChange,
  correction,
}: PropsSaisie<Extract<Reponse, { type: 'texte-a-trous' }>>) {
  if (q.type !== 'texte-a-trous') return null
  const morceaux = texteQ(q.texte, q.variables).split(/(\[\[[^\]]+\]\])/g)
  return (
    <p className="leading-loose">
      {morceaux.map((m, k) => {
        const t = /^\[\[([^\]]+)\]\]$/.exec(m)
        if (!t) return <span key={k}>{m}</span>
        const trou = q.trous.find((x) => x.id === t[1])
        if (!trou) return null
        const ok = correction?.details[trou.id]
        const valeur = reponse.trous[trou.id] ?? ''
        const classes = cn(
          'mx-1 h-9 rounded-lg border bg-[var(--surface-carte)] px-2 text-sm',
          correction ? (ok ? 'border-green-600' : 'border-red-600') : 'bordure',
        )
        const maj = (v: string) =>
          onChange({ type: 'texte-a-trous', trous: { ...reponse.trous, [trou.id]: v } })
        return (
          <span key={k} className="inline-flex flex-wrap items-center">
            {trou.choix?.length ? (
              <select
                aria-label={`Trou ${trou.id}`}
                value={valeur}
                disabled={Boolean(correction)}
                onChange={(e) => maj(e.target.value)}
                className={classes}
              >
                <option value="">…</option>
                {trou.choix.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            ) : (
              <input
                aria-label={`Trou ${trou.id}`}
                value={valeur}
                disabled={Boolean(correction)}
                onChange={(e) => maj(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                className={cn(classes, 'w-40')}
              />
            )}
            {correction && !ok && (
              <span className="text-sm font-medium text-green-800 dark:text-green-300">
                ({trou.reponses[0]})
              </span>
            )}
          </span>
        )
      })}
    </p>
  )
}

function Ordre({
  q,
  reponse,
  onChange,
  correction,
}: PropsSaisie<Extract<Reponse, { type: 'ordre' }>>) {
  const [depart] = useState(() => (q.type === 'ordre' ? melanger(q.elements) : []))
  if (q.type !== 'ordre') return null
  const liste = reponse.elements.length ? reponse.elements : depart
  const deplacer = (k: number, sens: -1 | 1) => {
    const out = [...liste]
    const j = k + sens
    if (j < 0 || j >= out.length) return
    ;[out[k], out[j]] = [out[j] as string, out[k] as string]
    onChange({ type: 'ordre', elements: out })
  }
  return (
    <div className="space-y-2">
      <p className="text-sm texte-doux">
        Remets les étapes dans l’ordre avec les flèches (de la première à la dernière).
      </p>
      <ol className="space-y-2">
        {liste.map((e, k) => {
          const ok = correction ? q.elements[k] === e : null
          return (
            <li
              key={e}
              className={cn(
                'flex items-center gap-2 rounded-xl border p-2',
                ok === null ? 'bordure' : ok ? 'border-green-600' : 'border-red-600',
              )}
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-full relief font-mono text-sm">
                {k + 1}
              </span>
              <span className="flex-1">{texteQ(e, q.variables)}</span>
              {!correction && (
                <span className="flex gap-1">
                  <button
                    type="button"
                    aria-label={`Monter « ${e} »`}
                    disabled={k === 0}
                    onClick={() => deplacer(k, -1)}
                    className="grid size-8 place-items-center rounded-lg hover:bg-[var(--surface-relief)] disabled:opacity-30"
                  >
                    <ArrowUp aria-hidden className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Descendre « ${e} »`}
                    disabled={k === liste.length - 1}
                    onClick={() => deplacer(k, 1)}
                    className="grid size-8 place-items-center rounded-lg hover:bg-[var(--surface-relief)] disabled:opacity-30"
                  >
                    <ArrowDown aria-hidden className="size-4" />
                  </button>
                </span>
              )}
              {correction && !ok && (
                <span className="text-xs text-green-800 dark:text-green-300">
                  place {q.elements.indexOf(e) + 1}
                </span>
              )}
            </li>
          )
        })}
      </ol>
      {!reponse.elements.length && !correction && (
        <button
          type="button"
          className="text-sm underline"
          onClick={() => onChange({ type: 'ordre', elements: liste })}
        >
          Cet ordre me convient
        </button>
      )}
    </div>
  )
}

function Calcul({
  q,
  reponse,
  onChange,
  correction,
}: PropsSaisie<Extract<Reponse, { type: 'calcul' }>>) {
  const id = useId()
  if (q.type !== 'calcul') return null
  const unite = { EUR: '€', pourcentage: '%', jours: 'jours', nombre: '' }[q.unite]
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">
        Ton résultat {unite && `(en ${unite})`}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={reponse.saisie}
          disabled={Boolean(correction)}
          onChange={(e) => onChange({ type: 'calcul', saisie: e.target.value })}
          className={cn(
            'h-10 w-40 rounded-lg border bg-[var(--surface-carte)] px-3 text-right font-mono',
            correction ? (correction.correct ? 'border-green-600' : 'border-red-600') : 'bordure',
          )}
        />
        <span>{unite}</span>
      </div>
      {correction?.attendu !== undefined && (
        <p
          className={
            correction.correct
              ? 'text-green-800 dark:text-green-300'
              : 'text-red-800 dark:text-red-300'
          }
        >
          Résultat attendu : <strong>{formaterResultat(correction.attendu, q.unite)}</strong>
        </p>
      )}
    </div>
  )
}

function QuelCanal({
  q,
  reponse,
  onChange,
  correction,
}: PropsSaisie<Extract<Reponse, { type: 'canal' }>>) {
  if (q.type !== 'canal') return null
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm">
        <span className="font-medium">Information à transmettre :</span>{' '}
        {texteQ(q.information, q.variables)}
      </legend>
      <p className="text-sm texte-doux">Quel(s) canal(aux) choisis-tu ?</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {q.canauxProposes.map((c: Canal) => {
          const coche = reponse.canaux.includes(c)
          const attendu = q.reponses.includes(c)
          const etat = correction
            ? attendu && coche
              ? 'bon'
              : !attendu && coche
                ? 'faux'
                : attendu
                  ? 'manque'
                  : null
            : null
          return (
            <label key={c} className={classeOption(etat, coche)}>
              <input
                type="checkbox"
                className="mt-1 size-4 accent-marque-700"
                checked={coche}
                disabled={Boolean(correction)}
                onChange={(e) =>
                  onChange({
                    type: 'canal',
                    canaux: e.target.checked
                      ? [...reponse.canaux, c]
                      : reponse.canaux.filter((x) => x !== c),
                  })
                }
              />
              <span className="flex-1">{CANAUX[c]}</span>
              <Marque etat={etat} />
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Zone de saisie adaptée au type (hors mini-cas, géré par l'appelant). */
export function Saisie({ q, reponse, onChange, correction }: PropsSaisie<Reponse>) {
  switch (reponse.type) {
    case 'choix-unique':
      return <ChoixUnique q={q} reponse={reponse} onChange={onChange} correction={correction} />
    case 'choix-multiple':
      return <ChoixMultiple q={q} reponse={reponse} onChange={onChange} correction={correction} />
    case 'vrai-faux':
      return <VraiFaux q={q} reponse={reponse} onChange={onChange} correction={correction} />
    case 'appariement':
      return <Appariement q={q} reponse={reponse} onChange={onChange} correction={correction} />
    case 'texte-a-trous':
      return <TexteATrous q={q} reponse={reponse} onChange={onChange} correction={correction} />
    case 'ordre':
      return <Ordre q={q} reponse={reponse} onChange={onChange} correction={correction} />
    case 'calcul':
      return <Calcul q={q} reponse={reponse} onChange={onChange} correction={correction} />
    case 'canal':
      return <QuelCanal q={q} reponse={reponse} onChange={onChange} correction={correction} />
    case 'mini-cas':
      return null
  }
}
