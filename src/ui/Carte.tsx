import type { HTMLAttributes } from 'react'
import { cn } from './cn'

export function Carte({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('carte p-4 sm:p-5', className)} {...rest} />
}
