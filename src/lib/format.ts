/** « 2025-06-10 » → « 10 juin 2025 » (midi local : pas de décalage de fuseau). */
export function dateFr(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** 45 → « 45 min » ; 125 → « 2 h 05 » ; 180 → « 3 h ». */
export function duree(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}

/** Nombre de jours entiers entre aujourd'hui et une date ISO (négatif si passée). */
export function joursAvant(iso: string, maintenant = new Date()): number {
  const cible = new Date(`${iso}T00:00:00`)
  const auj = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate())
  return Math.round((cible.getTime() - auj.getTime()) / 86_400_000)
}

export function pourcentage(v: number): string {
  return `${Math.round(v * 100)} %`
}
