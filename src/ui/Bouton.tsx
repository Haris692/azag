import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from './cn'

type Variante = 'principal' | 'secondaire' | 'discret' | 'danger'
type Taille = 'sm' | 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 select-none'
const variantes: Record<Variante, string> = {
  principal:
    'bg-marque-700 text-white hover:bg-marque-800 dark:bg-marque-400 dark:text-marque-950 dark:hover:bg-marque-300',
  secondaire: 'carte hover:bg-[var(--surface-relief)]',
  discret: 'hover:bg-[var(--surface-relief)]',
  danger: 'bg-red-700 text-white hover:bg-red-800',
}
const tailles: Record<Taille, string> = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
}

function classesBouton(variante: Variante = 'principal', taille: Taille = 'md') {
  return cn(base, variantes[variante], tailles[taille])
}

interface BoutonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  taille?: Taille
  icone?: ReactNode
}

export function Bouton({
  variante,
  taille,
  icone,
  className,
  children,
  type = 'button',
  ...rest
}: BoutonProps) {
  return (
    <button type={type} className={cn(classesBouton(variante, taille), className)} {...rest}>
      {icone}
      {children}
    </button>
  )
}

interface LienBoutonProps extends LinkProps {
  variante?: Variante
  taille?: Taille
  icone?: ReactNode
}

export function LienBouton({
  variante,
  taille,
  icone,
  className,
  children,
  ...rest
}: LienBoutonProps) {
  return (
    <Link className={cn(classesBouton(variante, taille), className)} {...rest}>
      {icone}
      {children}
    </Link>
  )
}
