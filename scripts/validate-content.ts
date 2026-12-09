/**
 * Valide tout le contenu (schémas zod + références croisées). Lancé avant chaque build :
 * une seule erreur bloque le build. Usage : npm run validate:content
 */
import { chargerTout } from './lib/charger'
import { verifierReferences } from './lib/verifications'

const ch = chargerTout()
const erreurs = [...ch.erreurs, ...verifierReferences(ch)]

const compte = Object.entries(ch.contenu)
  .map(([c, l]) => `${c} : ${l.length}`)
  .join(' · ')
console.log(`Contenu : ${compte} · patients : ${ch.patients.length}`)
console.log(
  `Données : référentiel (${ch.referentiel.competences.length} compétences), ${ch.reglementaire.valeurs.length} valeurs réglementaires, ${ch.examen.formats.length} formats d’examen, ${ch.structures.structures.length} structures`,
)

if (erreurs.length) {
  console.error(`\n✗ ${erreurs.length} erreur(s) :\n- ${erreurs.join('\n- ')}`)
  process.exit(1)
}
console.log('✓ Contenu valide')
