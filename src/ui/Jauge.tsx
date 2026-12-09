import { cn } from './cn'

const pct = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 100)

function couleur(v: number) {
  if (v >= 0.8) return 'var(--color-atteint)'
  if (v >= 0.5) return 'var(--color-partiel)'
  return 'var(--color-non-atteint)'
}

/** Jauge circulaire (SVG) ; neutre = couleur de marque au lieu du code atteint/partiel. */
export function Jauge({
  valeur,
  libelle,
  taille = 64,
  neutre = false,
}: {
  valeur: number
  libelle: string
  taille?: number
  neutre?: boolean
}) {
  const r = 26
  const c = 2 * Math.PI * r
  const p = pct(valeur)
  return (
    <svg
      width={taille}
      height={taille}
      viewBox="0 0 64 64"
      role="img"
      aria-label={`${libelle} : ${p} %`}
    >
      <circle cx="32" cy="32" r={r} fill="none" stroke="var(--bordure)" strokeWidth="7" />
      {p > 0 && (
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={neutre ? 'var(--color-marque-600)' : couleur(valeur)}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${(p / 100) * c} ${c}`}
          transform="rotate(-90 32 32)"
        />
      )}
      <text x="32" y="36.5" textAnchor="middle" fontSize="14" fontWeight="600" fill="currentColor">
        {p}%
      </text>
    </svg>
  )
}

export function BarreProgression({
  valeur,
  libelle,
  className,
}: {
  valeur: number
  libelle: string
  className?: string
}) {
  const p = pct(valeur)
  return (
    <div
      role="progressbar"
      aria-label={libelle}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={p}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-[var(--bordure)]', className)}
    >
      <div
        className="h-full rounded-full bg-marque-600 transition-all"
        style={{ width: `${p}%` }}
      />
    </div>
  )
}
