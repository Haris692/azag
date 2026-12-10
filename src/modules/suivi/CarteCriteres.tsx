import { Link } from 'react-router'
import { referentiel } from '@/data'
import type { MaitriseCritere } from '@/engine/maitrise'
import type { StatutCritere } from '@/schemas/sauvegarde'
import { cn } from '@/ui/cn'
import { LIBELLES_STATUTS, SYMBOLES_STATUTS } from './maitrise'

const FOND: Record<StatutCritere, string> = {
  atteint: 'bg-[var(--color-atteint)] text-white',
  partiel: 'bg-[var(--color-partiel)] text-[#0b0b0b]',
  'non-atteint': 'bg-[var(--color-non-atteint)] text-white',
}

function Case({ id, libelle, m }: { id: string; libelle: string; m: MaitriseCritere | undefined }) {
  const texte = m
    ? `${id} : ${LIBELLES_STATUTS[m.statut]} (${Math.round(m.score * 100)} %, ${m.n} réponse${m.n > 1 ? 's' : ''}). ${libelle}`
    : `${id} : pas encore travaillé. ${libelle}`
  return (
    <li>
      <span
        title={texte}
        aria-label={texte}
        role="img"
        className={cn(
          'grid size-8 place-items-center rounded-md text-sm font-bold',
          m ? FOND[m.statut] : 'border border-dashed border-[var(--texte-doux)] texte-doux',
        )}
      >
        <span aria-hidden>{m ? SYMBOLES_STATUTS[m.statut] : '·'}</span>
      </span>
    </li>
  )
}

/** Carte de chaleur des critères de performance : une case par critère, par compétence. */
export function CarteCriteres({
  parCritere,
}: {
  parCritere: ReadonlyMap<string, MaitriseCritere>
}) {
  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {referentiel.competences.map((c) => (
          <li key={c.id} className="flex items-center gap-3">
            <Link
              to={`/referentiel/${c.id}`}
              className="w-10 shrink-0 font-mono text-sm font-semibold hover:underline"
              title={c.intitule}
            >
              {c.id}
            </Link>
            <ul className="flex flex-wrap gap-0.5" aria-label={`Critères de ${c.id}`}>
              {c.criteres.map((cr) => (
                <Case key={cr.id} id={cr.id} libelle={cr.libelle} m={parCritere.get(cr.id)} />
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <ul aria-label="Légende" className="flex flex-wrap gap-x-4 gap-y-1 text-xs texte-doux">
        {(['atteint', 'partiel', 'non-atteint'] as const).map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className={cn(
                'grid size-4 place-items-center rounded text-[0.6rem] font-bold',
                FOND[s],
              )}
            >
              {SYMBOLES_STATUTS[s]}
            </span>
            {LIBELLES_STATUTS[s]}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-4 rounded border border-dashed border-[var(--texte-doux)]"
          />
          pas encore travaillé
        </li>
      </ul>
    </div>
  )
}
