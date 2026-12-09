import { useMemo, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { useTitre } from '@/app/useTitre'
import { dateFr } from '@/lib/format'
import { reglementaire } from '@/data'
import { formater } from '@/engine/reglementaire'
import { CATEGORIES_REGLEMENTAIRES, type ValeurReglementaire } from '@/schemas/reglementaire'
import { Avis } from '@/ui/Avis'
import { BadgeAVerifier } from '@/ui/Badge'
import { Carte } from '@/ui/Carte'
import { EnTetePage } from '@/ui/EnTetePage'

const LIBELLES: Record<(typeof CATEGORIES_REGLEMENTAIRES)[number], string> = {
  tarifs: 'Tarifs conventionnels',
  remboursement: 'Taux de remboursement',
  'reste-a-charge': 'Participations et franchises',
  hospitalisation: 'Hospitalisation',
  'acces-dossier': 'Accès au dossier médical',
  conservation: 'Durées de conservation',
  identitovigilance: 'Identitovigilance',
  teletransmission: 'Télétransmission',
  autre: 'Autres',
}

function LigneValeur({ v }: { v: ValeurReglementaire }) {
  return (
    <li className="space-y-1.5 py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <p className="max-w-2xl font-medium">{v.libelle}</p>
        <p className="text-lg font-semibold whitespace-nowrap text-marque-800 dark:text-marque-200">
          {formater(v)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs texte-doux">
        {v.aVerifier && <BadgeAVerifier note={v.note} />}
        {v.applicableDepuis && <span>Applicable depuis le {dateFr(v.applicableDepuis)}</span>}
        <span>Vérifié le {dateFr(v.verifieLe)}</span>
        <a
          href={v.source.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 underline underline-offset-2"
        >
          {v.source.libelle}
          <ExternalLink aria-hidden className="size-3" />
          <span className="sr-only">(nouvel onglet)</span>
        </a>
      </div>
      {v.note && <p className="text-sm texte-doux">{v.note}</p>}
      {v.historique && v.historique.length > 0 && (
        <p className="text-xs texte-doux">
          Avant :{' '}
          {v.historique.map((h, i) => (
            <span key={h.jusquAu}>
              {i > 0 && ' ; '}
              {formater({ valeur: h.valeur, unite: v.unite })} jusqu’au {dateFr(h.jusquAu)}
              {h.note ? ` (${h.note})` : ''}
            </span>
          ))}
        </p>
      )}
      <p className="font-mono text-[0.7rem] texte-doux">{v.id}</p>
    </li>
  )
}

export default function PageReglementaire() {
  useTitre('Valeurs réglementaires')
  const [seulementAVerifier, setSeulementAVerifier] = useState(false)
  const nbAVerifier = reglementaire.valeurs.filter((v) => v.aVerifier).length
  const groupes = useMemo(
    () =>
      CATEGORIES_REGLEMENTAIRES.map((c) => ({
        categorie: c,
        valeurs: reglementaire.valeurs.filter(
          (v) => v.categorie === c && (!seulementAVerifier || v.aVerifier),
        ),
      })).filter((g) => g.valeurs.length > 0),
    [seulementAVerifier],
  )

  return (
    <>
      <EnTetePage
        titre="Valeurs réglementaires"
        description="Tous les montants, taux et délais utilisés dans les exercices viennent de cette liste. Chacun cite sa source officielle et sa date de vérification."
      />
      <Avis genre="avertissement" className="mb-5" titre={`${nbAVerifier} valeur(s) à confirmer`}>
        <p>
          Ces chiffres changent régulièrement. Une valeur marquée « à vérifier » n’a pas pu être
          confirmée sur la source officielle : vérifie-la avec ta formatrice ou sur ameli.fr avant
          de l’apprendre par cœur.
        </p>
      </Avis>
      <label className="mb-4 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={seulementAVerifier}
          onChange={(e) => setSeulementAVerifier(e.target.checked)}
          className="size-4 accent-marque-700"
        />
        N’afficher que les valeurs à vérifier
      </label>
      <div className="space-y-5">
        {groupes.map((g) => (
          <section key={g.categorie} aria-labelledby={`cat-${g.categorie}`}>
            <h2 id={`cat-${g.categorie}`} className="mb-2 text-lg font-semibold">
              {LIBELLES[g.categorie]}
            </h2>
            <Carte>
              <ul className="divide-y divide-[var(--bordure)]">
                {g.valeurs.map((v) => (
                  <LigneValeur key={v.id} v={v} />
                ))}
              </ul>
            </Carte>
          </section>
        ))}
      </div>
    </>
  )
}
