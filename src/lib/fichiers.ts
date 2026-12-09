/** Déclenche le téléchargement d'un fichier généré dans le navigateur (rien n'est envoyé en ligne). */
export function telecharger(nom: string, contenu: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([contenu], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = nom
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function dateFichier(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function formaterOctets(n: number): string {
  const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })
  if (n < 1024) return `${n} o`
  if (n < 1024 ** 2) return `${nf.format(n / 1024)} Ko`
  if (n < 1024 ** 3) return `${nf.format(n / 1024 ** 2)} Mo`
  return `${nf.format(n / 1024 ** 3)} Go`
}
