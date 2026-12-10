import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useTitre } from '@/app/useTitre'
import { useCollection } from '@/content/useContenu'
import { referentiel } from '@/data'
import { dernieresTentatives, useTentatives } from '@/db/progression'
import { pluriel } from '@/lib/texte'
import type { StatutCritere, Tentative } from '@/schemas/sauvegarde'
import { Avis } from '@/ui/Avis'
import { Badge, type Ton } from '@/ui/Badge'
import { LienBouton } from '@/ui/Bouton'
import { Carte } from '@/ui/Carte'
import { EnTetePage } from '@/ui/EnTetePage'
import { BarreProgression } from '@/ui/Jauge'
import { Onglets } from '@/ui/Onglets'
import { texteQ } from '../qcm/outils'
import { GraphiqueActivite } from '../suivi/GraphiqueActivite'
import { LIBELLES_STATUTS, SYMBOLES_STATUTS, useMaitrise } from '../suivi/maitrise'

const MODULES_LIBELLES: Record<string, string> = {
  qcm: 'QCM',
  glossaire: 'Mini-jeux du glossaire',
  flashcards: 'Flashcards',
}

const TON_STATUT: Record<StatutCritere, Ton> = {
  atteint: 'atteint',
  partiel: 'partiel',
  'non-atteint': 'non-atteint',
}

const dateCourte = (t: number) =>
  new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

function Erreurs({ tentatives }: { tentatives: readonly Tentative[] }) {
  const questions = useCollection('questions')
  const termes = useCollection('glossaire')
  const parQuestion = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions])
  const parTerme = useMemo(() => new Map(termes.map((t) => [t.id, t])), [termes])
  const qcm = [...dernieresTentatives(tentatives).values()]
    .filter((t) => t.module === 'qcm' && t.correct === false)
    .sort((a, b) => b.date - a.date)
  // un terme : sa dernière réponse, jeux et flashcards confondus
  const dernierParTerme = new Map<string, Tentative>()
  for (const t of tentatives) {
    if (t.module === 'qcm' || !parTerme.has(t.itemId)) continue
    const p = dernierParTerme.get(t.itemId)
    if (!p || p.date <= t.date) dernierParTerme.set(t.itemId, t)
  }
  const termesRates = [...dernierParTerme.values()].filter((t) => t.correct === false)

  if (!qcm.length && !termesRates.length)
    return (
      <Avis genre="succes" titre="Aucune erreur en attente">
        <p>Tout ce que tu rates apparaîtra ici, jusqu’à ce que tu le réussisses.</p>
      </Avis>
    )

  return (
    <div className="space-y-5">
      {qcm.length > 0 && (
        <Carte className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Questions ({qcm.length})</h2>
            <LienBouton to="/qcm?mode=erreurs" taille="sm">
              Refaire ces questions
            </LienBouton>
          </div>
          <ul className="divide-y divide-[var(--bordure)]">
            {qcm.map((t) => {
              const q = parQuestion.get(t.itemId)
              if (!q) return null
              return (
                <li key={t.id} className="flex flex-wrap items-start gap-2 py-2 text-sm">
                  <span className="flex-1">{texteQ(q.enonce, q.variables)}</span>
                  <span className="flex gap-1">
                    {q.competences.map((c) => (
                      <Badge key={c} ton="marque">
                        {c}
                      </Badge>
                    ))}
                    <Badge>{dateCourte(t.date)}</Badge>
                  </span>
                </li>
              )
            })}
          </ul>
        </Carte>
      )}
      {termesRates.length > 0 && (
        <Carte className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Termes ({termesRates.length})</h2>
            <LienBouton to="/flashcards?source=termes" taille="sm">
              Réviser en flashcards
            </LienBouton>
          </div>
          <ul className="flex flex-wrap gap-1.5">
            {termesRates.map((t) => {
              const terme = parTerme.get(t.itemId)
              return terme ? (
                <li key={t.itemId}>
                  <Link
                    to={`/glossaire/terme/${terme.id}`}
                    className="inline-block rounded-full relief px-3 py-1 text-sm hover:underline"
                  >
                    {terme.terme}
                  </Link>
                </li>
              ) : null
            })}
          </ul>
        </Carte>
      )}
    </div>
  )
}

function taux(liste: readonly Tentative[]) {
  return liste.length ? liste.reduce((s, t) => s + t.score, 0) / liste.length : 0
}

function Statistiques({ tentatives }: { tentatives: readonly Tentative[] }) {
  const m = useMaitrise(tentatives)
  if (!tentatives.length)
    return <Avis genre="info">Les statistiques apparaîtront après tes premières réponses.</Avis>

  const parModule = new Map<string, Tentative[]>()
  for (const t of tentatives) parModule.set(t.module, [...(parModule.get(t.module) ?? []), t])
  const criteres = [...m.parCritere.values()].sort((a, b) => a.score - b.score)
  const libelleCritere = (id: string) =>
    referentiel.competences.flatMap((c) => c.criteres).find((c) => c.id === id)?.libelle ?? ''

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Carte>
          <p className="text-2xl font-bold">{tentatives.length}</p>
          <p className="text-sm texte-doux">réponses en tout</p>
        </Carte>
        <Carte>
          <p className="text-2xl font-bold">{Math.round(taux(tentatives) * 100)} %</p>
          <p className="text-sm texte-doux">de réussite moyenne</p>
        </Carte>
        <Carte>
          <p className="text-2xl font-bold">
            {m.parCritere.size} /{' '}
            {referentiel.competences.reduce((s, c) => s + c.criteres.length, 0)}
          </p>
          <p className="text-sm texte-doux">critères du REAC travaillés</p>
        </Carte>
      </div>

      <Carte>
        <GraphiqueActivite tentatives={tentatives} />
      </Carte>

      <Carte className="overflow-x-auto">
        <h2 className="mb-3 font-semibold">Par compétence</h2>
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead>
            <tr className="border-b bordure">
              <th className="px-2 py-2 font-medium whitespace-nowrap">Compétence</th>
              <th className="px-2 py-2 text-right font-medium whitespace-nowrap">Réponses</th>
              <th className="px-2 py-2 font-medium whitespace-nowrap">Réussite</th>
              <th className="px-2 py-2 text-right font-medium whitespace-nowrap">
                Maîtrise des critères
              </th>
            </tr>
          </thead>
          <tbody>
            {referentiel.competences.map((c) => {
              const liste = tentatives.filter((t) => t.competences.includes(c.id))
              const mc = m.competences.find((x) => x.id === c.id)
              return (
                <tr key={c.id} className="border-b bordure">
                  <td className="px-2 py-2">
                    <Link to={`/referentiel/${c.id}`} className="font-mono font-semibold underline">
                      {c.id}
                    </Link>{' '}
                    <span className="texte-doux">{c.intitule}</span>
                  </td>
                  <td className="px-2 py-2 text-right whitespace-nowrap">{liste.length}</td>
                  <td className="w-48 px-2 py-2">
                    {liste.length ? (
                      <span className="flex items-center gap-2">
                        <BarreProgression valeur={taux(liste)} libelle={`Réussite ${c.id}`} />
                        <span className="w-12 shrink-0 text-right whitespace-nowrap">
                          {Math.round(taux(liste) * 100)} %
                        </span>
                      </span>
                    ) : (
                      <span className="texte-doux">—</span>
                    )}
                  </td>
                  <td className="px-2 py-2 text-right whitespace-nowrap">
                    {mc ? `${Math.round(mc.score * 100)} % (${mc.travailles}/${mc.total})` : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Carte>

      <Carte className="overflow-x-auto">
        <h2 className="mb-1 font-semibold">Par critère de performance</h2>
        <p className="mb-3 text-sm texte-doux">Du plus faible au plus solide.</p>
        {criteres.length ? (
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead>
              <tr className="border-b bordure">
                <th className="px-2 py-2 font-medium whitespace-nowrap">Critère</th>
                <th className="px-2 py-2 text-right font-medium whitespace-nowrap">Réponses</th>
                <th className="px-2 py-2 text-right font-medium whitespace-nowrap">Statut</th>
              </tr>
            </thead>
            <tbody>
              {criteres.map((c) => (
                <tr key={c.id} className="border-b bordure">
                  <td className="px-2 py-2">
                    <span className="font-mono text-xs font-semibold">{c.id}</span>{' '}
                    {libelleCritere(c.id)}
                  </td>
                  <td className="px-2 py-2 text-right whitespace-nowrap">{c.n}</td>
                  <td className="px-2 py-2 text-right whitespace-nowrap">
                    <Badge ton={TON_STATUT[c.statut]}>
                      <span aria-hidden>{SYMBOLES_STATUTS[c.statut]}</span>
                      {LIBELLES_STATUTS[c.statut]} · {Math.round(c.score * 100)} %
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm texte-doux">Aucun critère travaillé pour l’instant.</p>
        )}
      </Carte>

      <Carte>
        <h2 className="mb-3 font-semibold">Par module</h2>
        <ul className="space-y-2">
          {[...parModule.entries()].map(([mod, liste]) => (
            <li key={mod} className="grid grid-cols-[1fr_8rem_3rem] items-center gap-3 text-sm">
              <span>
                {MODULES_LIBELLES[mod] ?? mod}{' '}
                <span className="texte-doux">({pluriel(liste.length, 'réponse')})</span>
              </span>
              <BarreProgression valeur={taux(liste)} libelle={`Réussite ${mod}`} />
              <span className="text-right">{Math.round(taux(liste) * 100)} %</span>
            </li>
          ))}
        </ul>
      </Carte>
    </div>
  )
}

export default function PageErreurs() {
  useTitre('Carnet d’erreurs')
  const tentatives = useTentatives()
  const [onglet, setOnglet] = useState('erreurs')
  return (
    <>
      <EnTetePage
        titre="Carnet d’erreurs"
        description="Ce que tu as raté reste ici tant que tu ne l’as pas réussi, et revient dans la révision espacée. Tes statistiques par compétence, par critère du REAC, par module et dans le temps."
      />
      {tentatives && (
        <Onglets
          libelle="Carnet d’erreurs"
          actif={onglet}
          onChange={setOnglet}
          onglets={[
            {
              id: 'erreurs',
              libelle: 'Erreurs à revoir',
              contenu: <Erreurs tentatives={tentatives} />,
            },
            {
              id: 'stats',
              libelle: 'Statistiques',
              contenu: <Statistiques tentatives={tentatives} />,
            },
          ]}
        />
      )}
    </>
  )
}
