import type { ReactNode } from 'react'

export function EnTetePage({
  titre,
  description,
  actions,
  surtitre,
}: {
  titre: string
  description?: ReactNode
  actions?: ReactNode
  surtitre?: ReactNode
}) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        {surtitre && <div className="text-sm texte-doux">{surtitre}</div>}
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{titre}</h1>
        {description && <div className="max-w-3xl texte-doux">{description}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  )
}
