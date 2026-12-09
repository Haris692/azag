import { LoaderCircle } from 'lucide-react'

export function Chargement({ libelle = 'Chargement…' }: { libelle?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-16 texte-doux">
      <LoaderCircle aria-hidden className="size-5 animate-spin" />
      {libelle}
    </div>
  )
}
