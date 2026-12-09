import type { ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'
import { cn } from './cn'

export type Ton =
  'neutre' | 'marque' | 'atteint' | 'partiel' | 'non-atteint' | 'avertissement' | 'info'

const tons: Record<Ton, string> = {
  neutre: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  marque: 'bg-marque-100 text-marque-800 dark:bg-marque-900 dark:text-marque-100',
  atteint: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200',
  partiel: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  'non-atteint': 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',
  avertissement: 'bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200',
  info: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
}

export function Badge({
  ton = 'neutre',
  children,
  className,
  title,
}: {
  ton?: Ton
  children: ReactNode
  className?: string
  title?: string
}) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        tons[ton],
        className,
      )}
    >
      {children}
    </span>
  )
}

/** Badge affiché sur toute valeur ou tout contenu marqué « aVerifier » (règle de contenu n° 3). */
export function BadgeAVerifier({ note }: { note?: string | undefined }) {
  return (
    <Badge ton="avertissement" title={note ?? 'Information à confirmer sur une source officielle'}>
      <TriangleAlert aria-hidden className="size-3" />à vérifier
    </Badge>
  )
}
