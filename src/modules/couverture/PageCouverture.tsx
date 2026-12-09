import { Link } from 'react-router'
import { useTitre } from '@/app/useTitre'
import { COLLECTIONS, type CollectionId } from '@/content/collections'
import { LIBELLES_RUBRIQUES, RUBRIQUES, taux, type Compte } from '@/engine/coverage'
import { pourcentage } from '@/lib/format'
import { Avis } from '@/ui/Avis'
import { Carte } from '@/ui/Carte'
import { Chargement } from '@/ui/Chargement'
import { EnTetePage } from '@/ui/EnTetePage'
import { BarreProgression, Jauge } from '@/ui/Jauge'
import { useCouverture } from './useCouverture'

const COURTS: Record<(typeof RUBRIQUES)[number], string> = {
  criteres: 'Critères',
  sfTechniques: 'SF tech.',
  sfOrganisationnels: 'SF org.',
  sfRelationnels: 'SF rel.',
  savoirs: 'Savoirs',
}

function Cellule({ c }: { c: Compte }) {
  if (c.total === 0) return <td className="px-2 py-2 text-center texte-doux">—</td>
  return (
    <td className="px-2 py-2 text-center tabular-nums">
      {c.couverts}/{c.total}
    </td>
  )
}

export default function PageCouverture() {
  useTitre('Couverture du REAC')
  const { etat, erreur } = useCouverture()

  return (
    <>
      <EnTetePage
        titre="Couverture du REAC"
        description="Part du référentiel travaillée par au moins un contenu de l’app (terme, question, scénario…). Elle augmente à chaque lot de contenu."
      />
      {erreur && (
        <Avis genre="erreur" titre="Impossible de calculer la couverture">
          {erreur}
        </Avis>
      )}
      {!etat && !erreur && <Chargement libelle="Calcul de la couverture…" />}
      {etat && (
        <div className="space-y-6">
          <div className="grid gap-5 md:grid-cols-3">
            <Carte className="flex items-center gap-4">
              <Jauge
                valeur={taux(etat.couverture.global)}
                libelle="Couverture globale du REAC"
                taille={88}
                neutre
              />
              <div>
                <p className="text-sm texte-doux">Couverture globale</p>
                <p className="text-2xl font-bold tabular-nums">
                  {etat.couverture.global.couverts} / {etat.couverture.global.total}
                </p>
                <p className="text-sm texte-doux">critères, savoir-faire et savoirs</p>
              </div>
            </Carte>
            <Carte className="md:col-span-2">
              <h2 className="mb-2 font-semibold">Contenu disponible</h2>
              <ul className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                {(Object.keys(COLLECTIONS) as CollectionId[]).map((id) => (
                  <li key={id} className="rounded-lg relief p-2">
                    <span className="block text-xl font-semibold tabular-nums">
                      {etat.contenu[id]}
                    </span>
                    <span className="texte-doux">{COLLECTIONS[id].libelle}</span>
                  </li>
                ))}
              </ul>
            </Carte>
          </div>

          {etat.couverture.erreurs.length > 0 && (
            <Avis genre="avertissement" titre="Références inconnues dans le contenu">
              <ul className="list-disc pl-5">
                {etat.couverture.erreurs.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </Avis>
          )}

          <section aria-labelledby="titre-tableau">
            <h2 id="titre-tableau" className="mb-2 text-lg font-semibold">
              Par compétence
            </h2>
            <Carte className="overflow-x-auto p-0 sm:p-0">
              <table className="w-full min-w-[42rem] text-sm">
                <caption className="sr-only">
                  Éléments du référentiel couverts, par compétence et par rubrique
                </caption>
                <thead className="border-b bordure text-left text-xs texte-doux">
                  <tr>
                    <th scope="col" className="px-3 py-2">
                      Compétence
                    </th>
                    {RUBRIQUES.map((r) => (
                      <th
                        key={r}
                        scope="col"
                        className="px-2 py-2 text-center"
                        title={LIBELLES_RUBRIQUES[r]}
                      >
                        <abbr title={LIBELLES_RUBRIQUES[r]} className="no-underline">
                          {COURTS[r]}
                        </abbr>
                      </th>
                    ))}
                    <th scope="col" className="w-40 px-3 py-2">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--bordure)]">
                  {etat.couverture.competences.map((c) => (
                    <tr key={c.id}>
                      <th scope="row" className="px-3 py-2 text-left font-normal">
                        <Link
                          to={`/referentiel/${c.id}`}
                          className="font-mono font-semibold underline-offset-2 hover:underline"
                        >
                          {c.id}
                        </Link>{' '}
                        <span className="texte-doux">{c.intitule}</span>
                      </th>
                      {RUBRIQUES.map((r) => (
                        <Cellule key={r} c={c.rubriques[r]} />
                      ))}
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <BarreProgression
                            valeur={taux(c.total)}
                            libelle={`Couverture de ${c.id}`}
                          />
                          <span className="w-10 text-right tabular-nums">
                            {pourcentage(taux(c.total))}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Carte>
          </section>

          <section aria-labelledby="titre-manquants" className="space-y-2">
            <h2 id="titre-manquants" className="text-lg font-semibold">
              Éléments pas encore couverts
            </h2>
            {etat.couverture.competences.map((c) =>
              c.manquants.length === 0 ? null : (
                <details key={c.id} className="carte p-3">
                  <summary className="cursor-pointer font-medium">
                    {c.id} · {c.manquants.length} élément(s)
                  </summary>
                  <ul className="mt-2 space-y-1 text-sm">
                    {c.manquants.map((m) => (
                      <li key={m.id} className="flex gap-3">
                        <span className="w-20 shrink-0 font-mono text-xs texte-doux">{m.id}</span>
                        <span>{m.libelle}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ),
            )}
          </section>
        </div>
      )}
    </>
  )
}
