import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme, type Theme } from './theme'
import { cn } from '@/ui/cn'

const OPTIONS: { valeur: Theme; libelle: string; icone: typeof Sun }[] = [
  { valeur: 'clair', libelle: 'Clair', icone: Sun },
  { valeur: 'sombre', libelle: 'Sombre', icone: Moon },
  { valeur: 'systeme', libelle: 'Système', icone: Monitor },
]

export function BasculeTheme({ compact = false }: { compact?: boolean }) {
  const { theme, choisir } = useTheme()
  return (
    <div
      role="group"
      aria-label="Thème d’affichage"
      className="inline-flex rounded-lg border bordure p-0.5"
    >
      {OPTIONS.map(({ valeur, libelle, icone: Icone }) => (
        <button
          key={valeur}
          type="button"
          aria-pressed={theme === valeur}
          aria-label={compact ? `Thème ${libelle.toLowerCase()}` : undefined}
          title={compact ? `Thème ${libelle.toLowerCase()}` : undefined}
          onClick={() => choisir(valeur)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium',
            theme === valeur
              ? 'bg-marque-700 text-white dark:bg-marque-400 dark:text-marque-950'
              : 'texte-doux hover:bg-[var(--surface-relief)]',
          )}
        >
          <Icone aria-hidden className="size-4" />
          {!compact && libelle}
        </button>
      ))}
    </div>
  )
}
