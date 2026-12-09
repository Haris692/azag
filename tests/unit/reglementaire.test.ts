import { describe, expect, it } from 'vitest'
import { indexReglementaire, reglementaire } from '@/data'
import { formater, indexer, referencesCitees, resoudreTexte } from '@/engine/reglementaire'

const NBSP = ' '

describe('valeurs réglementaires', () => {
  it('formate en français avec espace insécable', () => {
    expect(formater({ valeur: 2, unite: 'EUR' })).toBe(`2${NBSP}€`)
    expect(formater({ valeur: 26.5, unite: 'EUR' })).toBe(`26,50${NBSP}€`)
    expect(formater({ valeur: 70, unite: 'pourcentage' })).toBe(`70${NBSP}%`)
    expect(formater({ valeur: 1, unite: 'jours' })).toBe(`1${NBSP}jour`)
    expect(formater({ valeur: 8, unite: 'jours' })).toBe(`8${NBSP}jours`)
    expect(formater({ valeur: 48, unite: 'heures' })).toBe(`48${NBSP}heures`)
    expect(formater({ valeur: 2, unite: 'mois' })).toBe(`2${NBSP}mois`)
    expect(formater({ valeur: 20, unite: 'ans' })).toBe(`20${NBSP}ans`)
    expect(formater({ valeur: 1500, unite: 'nombre' })).toBe(`1${' '}500`)
  })

  it('remplace les références {{reg:…}} et laisse intactes les inconnues', () => {
    const index = indexer({
      meta: { description: 'test', miseAJour: '2026-01-01' },
      valeurs: [
        {
          id: 'x.montant',
          categorie: 'autre',
          libelle: 'Montant test',
          valeur: 2,
          unite: 'EUR',
          source: { libelle: 'Test', url: 'https://example.org' },
          verifieLe: '2026-01-01',
          aVerifier: false,
        },
      ],
    })
    expect(resoudreTexte('Il paie {{reg:x.montant}}.', index)).toBe(`Il paie 2${NBSP}€.`)
    expect(resoudreTexte('{{reg:inconnu}}', index)).toBe('{{reg:inconnu}}')
  })

  it('liste les références citées dans un texte ou une formule', () => {
    expect(referencesCitees('{{reg:a.b}} et {{reg:c}}').sort()).toEqual(['a.b', 'c'])
    expect(
      referencesCitees('base * (1 - reg:remboursement.taux-amo) - reg:pf.montant').sort(),
    ).toEqual(['pf.montant', 'remboursement.taux-amo'])
  })

  it('l’index contient toutes les valeurs du fichier', () => {
    expect(indexReglementaire.size).toBe(reglementaire.valeurs.length)
  })
})
