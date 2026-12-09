import type { ReactNode } from 'react'
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { cn } from './cn'

type Genre = 'info' | 'avertissement' | 'erreur' | 'succes'
const styles: Record<Genre, string> = {
  info: 'border-sky-300 bg-sky-50 text-sky-950 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-100',
  avertissement:
    'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100',
  erreur:
    'border-red-300 bg-red-50 text-red-950 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100',
  succes:
    'border-green-300 bg-green-50 text-green-950 dark:border-green-800 dark:bg-green-950/40 dark:text-green-100',
}
const icones: Record<Genre, ReactNode> = {
  info: <Info aria-hidden className="mt-0.5 size-5 shrink-0" />,
  avertissement: <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />,
  erreur: <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />,
  succes: <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0" />,
}

export function Avis({
  genre = 'info',
  titre,
  children,
  className,
}: {
  genre?: Genre
  titre?: string
  children?: ReactNode
  className?: string
}) {
  return (
    <div
      role={genre === 'erreur' ? 'alert' : 'note'}
      className={cn('flex gap-3 rounded-xl border p-3 text-sm', styles[genre], className)}
    >
      {icones[genre]}
      <div className="space-y-1">
        {titre && <p className="font-semibold">{titre}</p>}
        {children}
      </div>
    </div>
  )
}
