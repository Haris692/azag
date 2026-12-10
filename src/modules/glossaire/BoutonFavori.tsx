import { Star } from 'lucide-react'
import { basculerFavori } from '@/db/progression'
import { Bouton } from '@/ui/Bouton'
import { cn } from '@/ui/cn'

export function BoutonFavori({
  id,
  actif,
  libelleTerme,
  compact = false,
}: {
  id: string
  actif: boolean
  libelleTerme: string
  compact?: boolean
}) {
  const icone = (
    <Star
      aria-hidden
      className={cn(
        'size-4',
        actif && 'fill-amber-400 text-amber-500 dark:fill-amber-300 dark:text-amber-300',
      )}
    />
  )
  if (compact) {
    return (
      <button
        type="button"
        aria-pressed={actif}
        aria-label={`${actif ? 'Retirer' : 'Ajouter'} « ${libelleTerme} » ${actif ? 'des' : 'aux'} favoris`}
        onClick={() => void basculerFavori('terme', id)}
        className="grid size-8 shrink-0 place-items-center rounded-lg hover:bg-[var(--surface-relief)]"
      >
        {icone}
      </button>
    )
  }
  return (
    <Bouton
      variante="secondaire"
      taille="sm"
      aria-pressed={actif}
      icone={icone}
      onClick={() => void basculerFavori('terme', id)}
    >
      {actif ? 'Favori' : 'Ajouter aux favoris'}
    </Bouton>
  )
}
