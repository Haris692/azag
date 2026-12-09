import { X } from 'lucide-react'
import { cn } from './cn'
import { useToasts } from './toasts'

export function ZoneToasts() {
  const { toasts, fermer } = useToasts()
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.genre === 'erreur' ? 'alert' : 'status'}
          className={cn(
            'pointer-events-auto flex max-w-md items-center gap-3 rounded-xl px-4 py-3 text-sm shadow-lg',
            t.genre === 'erreur'
              ? 'bg-red-700 text-white'
              : 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900',
          )}
        >
          <span className="flex-1">{t.message}</span>
          {t.action && (
            <button
              type="button"
              className="rounded-md bg-white/15 px-2 py-1 font-semibold hover:bg-white/25 dark:bg-black/10"
              onClick={() => {
                t.action?.onClick()
                fermer(t.id)
              }}
            >
              {t.action.libelle}
            </button>
          )}
          <button
            type="button"
            aria-label="Fermer"
            className="rounded p-1 hover:bg-white/15"
            onClick={() => fermer(t.id)}
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
