import { useState } from 'react'
import { activiteParJour } from '@/engine/maitrise'
import { useMaintenant } from '@/lib/temps'
import type { Tentative } from '@/schemas/sauvegarde'

const jourCourt = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

/** Réponses par jour sur les `jours` derniers jours (barres + tableau accessible). */
export function GraphiqueActivite({
  tentatives,
  jours = 30,
}: {
  tentatives: readonly Tentative[]
  jours?: number
}) {
  const [survol, setSurvol] = useState<number | null>(null)
  const maintenant = useMaintenant()
  const donnees = activiteParJour(
    tentatives.map((t) => t.date),
    maintenant,
    jours,
  ).map((d) => {
    const duJour = tentatives.filter((t) => {
      const x = new Date(t.date)
      return (
        `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` ===
        d.jour
      )
    })
    const reussies = duJour.filter((t) => t.correct).length
    return { ...d, reussies }
  })
  const max = Math.max(1, ...donnees.map((d) => d.n))
  const largeur = 600
  const hauteur = 140
  const pas = largeur / donnees.length
  const barre = Math.max(2, pas - 2)
  const actif = survol !== null ? donnees[survol] : undefined

  return (
    <figure className="space-y-2">
      <figcaption className="text-sm texte-doux">
        Nombre de réponses par jour, {jours} derniers jours
      </figcaption>
      <div className="relative">
        <svg
          viewBox={`0 0 ${largeur} ${hauteur + 20}`}
          className="w-full"
          role="img"
          aria-label={`Activité des ${jours} derniers jours : ${donnees.reduce((s, d) => s + d.n, 0)} réponses au total`}
        >
          <line
            x1="0"
            x2={largeur}
            y1={hauteur}
            y2={hauteur}
            stroke="var(--bordure)"
            strokeWidth="1"
          />
          {donnees.map((d, i) => {
            const h = (d.n / max) * (hauteur - 10)
            const x = i * pas + 1
            return (
              <g
                key={d.jour}
                onPointerEnter={() => setSurvol(i)}
                onPointerLeave={() => setSurvol(null)}
              >
                <rect x={i * pas} y="0" width={pas} height={hauteur} fill="transparent" />
                {d.n > 0 && (
                  <path
                    d={`M${x},${hauteur} v${-Math.max(0, h - 4)} q0,-4 4,-4 h${barre - 8} q4,0 4,4 v${Math.max(0, h - 4)} z`}
                    fill={survol === i ? 'var(--color-marque-800)' : 'var(--color-marque-600)'}
                  />
                )}
              </g>
            )
          })}
          {[0, Math.floor(donnees.length / 2), donnees.length - 1].map((i) => {
            const d = donnees[i]
            return d ? (
              <text
                key={d.jour}
                x={i * pas + pas / 2}
                y={hauteur + 15}
                fontSize="11"
                textAnchor={i === 0 ? 'start' : i === donnees.length - 1 ? 'end' : 'middle'}
                fill="var(--texte-doux)"
              >
                {jourCourt(d.jour)}
              </text>
            ) : null
          })}
        </svg>
        {actif && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 right-0 rounded-lg carte px-3 py-2 text-xs shadow-sm"
          >
            <p className="font-semibold">{jourCourt(actif.jour)}</p>
            <p>
              {actif.n} réponse{actif.n > 1 ? 's' : ''} · {actif.reussies} juste
              {actif.reussies > 1 ? 's' : ''}
            </p>
          </div>
        )}
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer texte-doux">Voir le tableau</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="border-b bordure">
              <th className="py-1 font-medium">Jour</th>
              <th className="py-1 text-right font-medium">Réponses</th>
              <th className="py-1 text-right font-medium">Justes</th>
            </tr>
          </thead>
          <tbody>
            {donnees
              .filter((d) => d.n > 0)
              .map((d) => (
                <tr key={d.jour} className="border-b bordure">
                  <td className="py-1">{jourCourt(d.jour)}</td>
                  <td className="py-1 text-right">{d.n}</td>
                  <td className="py-1 text-right">{d.reussies}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
