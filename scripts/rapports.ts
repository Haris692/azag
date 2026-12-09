/**
 * Génère COUVERTURE_REAC.md et CONTENU_A_VERIFIER.md à la racine.
 * Usage : npm run rapports        (écrit les fichiers)
 *         npm run rapports:check  (échoue si les fichiers ne sont pas à jour ; utilisé en CI)
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { calculerCouverture, LIBELLES_RUBRIQUES, RUBRIQUES, taux } from '../src/engine/coverage'
import { formater } from '../src/engine/reglementaire'
import { chargerTout, ROOT } from './lib/charger'
import { itemsCouvrants } from './lib/verifications'

const ch = chargerTout()
if (ch.erreurs.length) {
  console.error('Contenu invalide, lancer « npm run validate:content ».')
  process.exit(1)
}

const pct = (x: number) => `${Math.round(x * 100)} %`
const barre = (x: number) => {
  const n = Math.round(x * 10)
  return '█'.repeat(n) + '░'.repeat(10 - n)
}

// --- COUVERTURE_REAC.md ----------------------------------------------------
const cov = calculerCouverture(ch.referentiel, itemsCouvrants(ch))
const nbItems = Object.values(ch.contenu).reduce((s, l) => s + l.length, 0)
const L: string[] = []
L.push('# Couverture du REAC par le contenu de SAMA Trainer', '')
L.push('> Fichier généré par `npm run rapports` : ne pas modifier à la main.')
L.push(
  `> Référentiel : REAC ${ch.referentiel.meta.codeTitre} v${ch.referentiel.meta.millesime} (${ch.referentiel.meta.reac.dateValidation}). Contenu analysé : ${nbItems} élément(s).`,
  '',
)
L.push(
  `**Couverture globale : ${cov.global.couverts} / ${cov.global.total} éléments (${pct(taux(cov.global))})**`,
  '',
)
L.push(
  'Un élément (critère de performance, savoir-faire ou savoir) est couvert quand au moins un contenu le déclare dans `couvre` (ou dans `criteres` pour une question).',
  '',
)
L.push(
  '| Compétence | Critères | SF techniques | SF organisationnels | SF relationnels | Savoirs | Total |',
)
L.push('|---|---|---|---|---|---|---|')
for (const c of cov.competences) {
  const cells = RUBRIQUES.map((r) =>
    c.rubriques[r].total ? `${c.rubriques[r].couverts}/${c.rubriques[r].total}` : '—',
  )
  L.push(
    `| **${c.id}** ${c.intitule} | ${cells.join(' | ')} | ${barre(taux(c.total))} ${pct(taux(c.total))} |`,
  )
}
L.push('', '## Éléments non couverts', '')
for (const c of cov.competences) {
  if (!c.manquants.length) continue
  L.push(
    `### ${c.id} — ${c.intitule} (${c.manquants.length} manquant${c.manquants.length > 1 ? 's' : ''})`,
    '',
  )
  for (const r of RUBRIQUES) {
    const m = c.manquants.filter((x) => x.rubrique === r)
    if (!m.length) continue
    L.push(`*${LIBELLES_RUBRIQUES[r]}*`, '')
    for (const x of m) L.push(`- \`${x.id}\` ${x.libelle}`)
    L.push('')
  }
}
const couverture = L.join('\n').replace(/\n+$/, '') + '\n'

// --- CONTENU_A_VERIFIER.md --------------------------------------------------
const V: string[] = []
V.push('# Contenu à vérifier', '')
V.push('> Fichier généré par `npm run rapports` : ne pas modifier à la main.')
V.push(
  '> À relire avec ta formatrice. Une fois un point confirmé sur une source officielle, passe `aVerifier` à `false`, mets à jour `verifieLe` et la source, puis relance `npm run rapports`.',
  '',
)
const regAV = ch.reglementaire.valeurs.filter((v) => v.aVerifier)
V.push(`## Valeurs réglementaires (src/data/reglementaire.json) — ${regAV.length} à vérifier`, '')
if (regAV.length) {
  V.push('| Identifiant | Libellé | Valeur actuelle | Source | Note |')
  V.push('|---|---|---|---|---|')
  for (const v of regAV) {
    V.push(
      `| \`${v.id}\` | ${v.libelle} | ${formater(v)} | [${v.source.libelle}](${v.source.url}) | ${v.note ?? ''} |`,
    )
  }
} else V.push('Aucune.')
V.push('')
let totalContenu = 0
for (const [collection, liste] of Object.entries(ch.contenu)) {
  const av = liste.filter((e) => e.data.aVerifier)
  totalContenu += av.length
  if (!av.length) continue
  V.push(`## ${collection} — ${av.length} à vérifier`, '')
  for (const e of av)
    V.push(
      `- \`${e.data.id}\` (${e.fichier})${e.data.noteVerification ? ' : ' + e.data.noteVerification : ''}`,
    )
  V.push('')
}
if (!totalContenu) V.push('## Contenu pédagogique', '', 'Aucun élément marqué « à vérifier ».', '')
V.push('## Autres points', '')
V.push(`- ${ch.structures.meta.avertissement}`)
for (const r of ch.referentiel.meta.remarques) V.push(`- Référentiel : ${r}`)
const aVerifier = V.join('\n').replace(/\n+$/, '') + '\n'

// --- Écriture ou contrôle ---------------------------------------------------
const sorties: [string, string][] = [
  ['COUVERTURE_REAC.md', couverture],
  ['CONTENU_A_VERIFIER.md', aVerifier],
]
const check = process.argv.includes('--check')
let obsolete = false
for (const [nom, texte] of sorties) {
  const chemin = join(ROOT, nom)
  const actuel = existsSync(chemin) ? readFileSync(chemin, 'utf8') : ''
  if (check) {
    if (actuel !== texte) {
      console.error(`✗ ${nom} n’est pas à jour : lancer « npm run rapports » et committer.`)
      obsolete = true
    }
  } else if (actuel !== texte) {
    writeFileSync(chemin, texte)
    console.log(`→ ${nom} mis à jour`)
  }
}
if (obsolete) process.exit(1)
console.log(
  `Couverture : ${cov.global.couverts}/${cov.global.total} (${pct(taux(cov.global))}) · valeurs à vérifier : ${regAV.length} · contenus à vérifier : ${totalContenu}`,
)
