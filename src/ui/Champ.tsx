import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import { cn } from './cn'

const classeChamp = 'h-10 w-full rounded-lg border bordure bg-[var(--surface-carte)] px-3 text-sm'

export function ChampTexte({
  libelle,
  aide,
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { libelle: string; aide?: ReactNode }) {
  const id = useId()
  return (
    <div className={cn('space-y-1', className)}>
      <label htmlFor={id} className="block text-sm font-medium">
        {libelle}
      </label>
      <input
        id={id}
        aria-describedby={aide ? `${id}-aide` : undefined}
        className={classeChamp}
        {...rest}
      />
      {aide && (
        <p id={`${id}-aide`} className="text-xs texte-doux">
          {aide}
        </p>
      )}
    </div>
  )
}

export function ChampSelect({
  libelle,
  aide,
  options,
  className,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & {
  libelle: string
  aide?: ReactNode
  options: { valeur: string; libelle: string }[]
}) {
  const id = useId()
  return (
    <div className={cn('space-y-1', className)}>
      <label htmlFor={id} className="block text-sm font-medium">
        {libelle}
      </label>
      <select
        id={id}
        aria-describedby={aide ? `${id}-aide` : undefined}
        className={classeChamp}
        {...rest}
      >
        {options.map((o) => (
          <option key={o.valeur} value={o.valeur}>
            {o.libelle}
          </option>
        ))}
      </select>
      {aide && (
        <p id={`${id}-aide`} className="text-xs texte-doux">
          {aide}
        </p>
      )}
    </div>
  )
}
