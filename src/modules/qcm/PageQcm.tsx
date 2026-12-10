import { useMemo, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { useTitre } from '@/app/useTitre'
import { useCollection } from '@/content/useContenu'
import { referentiel } from '@/data'
import { dernieresTentatives, idContenuCarte, useCartes, useTentatives } from '@/db/progression'
import { cartesDues } from '@/engine/srs'
import { melanger, pluriel } from '@/lib/texte'
import { useMaintenant } from '@/lib/temps'
import type { CompetenceId } from '@/schemas/common'
import type { Question } from '@/schemas/questions'
import { Avis } from '@/ui/Avis'
import { Bouton } from '@/ui/Bouton'
import { Carte } from '@/ui/Carte'
import { ChampSelect } from '@/ui/Champ'
import { EnTetePage } from '@/ui/EnTetePage'
import { Onglets } from '@/ui/Onglets'
import { LIBELLES_TYPES, type ModeQcm } from './outils'
import { Session } from './Session'

export const TAILLE_SERIE_CHRONO = 20
/** Une minute par question en moyenne. */
export const DUREE_SERIE_CHRONO_MIN = 20

interface Filtres {
  ccp: string
  competence: string
  theme: string
  niveau: string
  type: string
}

function filtrer(questions: readonly Question[], f: Filtres) {
  const activite = referentiel.activites.find((a) => a.ccp === f.ccp)
  return questions.filter(
    (q) =>
      (!activite || q.competences.some((c) => activite.competences.includes(c))) &&
      (!f.competence || q.competences.includes(f.competence as CompetenceId)) &&
      (!f.theme || q.tags.includes(f.theme)) &&
      (!f.niveau || String(q.niveau) === f.niveau) &&
      (!f.type || q.type === f.type),
  )
}

function ChampsFiltres({
  f,
  setF,
  questions,
  avecType = true,
}: {
  f: Filtres
  setF: (f: Filtres) => void
  questions: readonly Question[]
  avecType?: boolean
}) {
  const themes = useMemo(
    () => [...new Set(questions.flatMap((q) => q.tags))].sort((a, b) => a.localeCompare(b, 'fr')),
    [questions],
  )
  const maj = (cle: keyof Filtres) => (e: { target: { value: string } }) =>
    setF({ ...f, [cle]: e.target.value })
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <ChampSelect
        libelle="Certificat (CCP)"
        value={f.ccp}
        onChange={maj('ccp')}
        options={[
          { valeur: '', libelle: 'Les deux' },
          ...referentiel.activites.map((a) => ({
            valeur: a.ccp,
            libelle: `${a.ccp} · ${a.intitule}`,
          })),
        ]}
      />
      <ChampSelect
        libelle="Compétence"
        value={f.competence}
        onChange={maj('competence')}
        options={[
          { valeur: '', libelle: 'Toutes' },
          ...referentiel.competences.map((c) => ({
            valeur: c.id,
            libelle: `${c.id} · ${c.intitule}`,
          })),
        ]}
      />
      <ChampSelect
        libelle="Thème"
        value={f.theme}
        onChange={maj('theme')}
        options={[
          { valeur: '', libelle: 'Tous' },
          ...themes.map((t) => ({ valeur: t, libelle: t })),
        ]}
      />
      <ChampSelect
        libelle="Niveau"
        value={f.niveau}
        onChange={maj('niveau')}
        options={[
          { valeur: '', libelle: 'Tous' },
          { valeur: '1', libelle: '1 · découverte' },
          { valeur: '2', libelle: '2 · intermédiaire' },
          { valeur: '3', libelle: '3 · examen' },
        ]}
      />
      {avecType && (
        <ChampSelect
          libelle="Type de question"
          value={f.type}
          onChange={maj('type')}
          options={[
            { valeur: '', libelle: 'Tous' },
            ...Object.entries(LIBELLES_TYPES).map(([valeur, libelle]) => ({ valeur, libelle })),
          ]}
        />
      )}
    </div>
  )
}

interface Lancement {
  questions: Question[]
  mode: ModeQcm
  dureeMin?: number
}

function Contenu() {
  const questions = useCollection('questions')
  const tentatives = useTentatives()
  const cartes = useCartes()
  const maintenant = useMaintenant()
  const [params] = useSearchParams()
  const [onglet, setOnglet] = useState(() => {
    const m = params.get('mode')
    return m === 'chrono' || m === 'erreurs' || m === 'srs' ? m : 'libre'
  })
  const [f, setF] = useState<Filtres>({
    ccp: '',
    competence: params.get('competence') ?? '',
    theme: '',
    niveau: '',
    type: '',
  })
  const [nombre, setNombre] = useState('20')
  const [lance, setLance] = useState<Lancement | null>(null)

  const parId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions])
  const erreurs = useMemo(() => {
    if (!tentatives) return []
    return [...dernieresTentatives(tentatives).values()]
      .filter((t) => t.module === 'qcm' && t.correct === false)
      .map((t) => parId.get(t.itemId))
      .filter((q): q is Question => Boolean(q))
  }, [tentatives, parId])
  const dues = useMemo(() => {
    if (!cartes) return []
    return cartesDues(
      cartes.filter((c) => c.type === 'question'),
      maintenant,
    )
      .map((c) => parId.get(idContenuCarte(c.id)))
      .filter((q): q is Question => Boolean(q))
  }, [cartes, parId, maintenant])

  if (lance) {
    return (
      <Session
        questions={lance.questions}
        mode={lance.mode}
        dureeMin={lance.dureeMin}
        onQuitter={() => setLance(null)}
      />
    )
  }

  const selection = filtrer(questions, f)
  const n = nombre === 'tout' ? selection.length : Math.min(Number(nombre), selection.length)

  return (
    <Onglets
      libelle="Modes d’entraînement"
      actif={onglet}
      onChange={setOnglet}
      onglets={[
        {
          id: 'libre',
          libelle: 'Entraînement libre',
          contenu: (
            <Carte className="space-y-4">
              <p className="texte-doux">
                Choisis tes questions. La correction s’affiche après chaque réponse.
              </p>
              <ChampsFiltres f={f} setF={setF} questions={questions} />
              <div className="flex flex-wrap items-end gap-3">
                <ChampSelect
                  libelle="Nombre de questions"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-48"
                  options={[
                    { valeur: '10', libelle: '10' },
                    { valeur: '20', libelle: '20' },
                    { valeur: '30', libelle: '30' },
                    { valeur: 'tout', libelle: 'Toutes' },
                  ]}
                />
                <Bouton
                  disabled={!selection.length}
                  onClick={() =>
                    setLance({ questions: melanger(selection).slice(0, n), mode: 'libre' })
                  }
                >
                  Commencer ({pluriel(n, 'question')})
                </Bouton>
              </div>
              <p role="status" className="text-sm texte-doux">
                {pluriel(selection.length, 'question disponible', 'questions disponibles')} avec ces
                filtres.
              </p>
            </Carte>
          ),
        },
        {
          id: 'chrono',
          libelle: 'Série chronométrée',
          contenu: (
            <Carte className="space-y-4">
              <p>
                {TAILLE_SERIE_CHRONO} questions tirées au hasard en {DUREE_SERIE_CHRONO_MIN}{' '}
                minutes, comme un entraînement à l’écrit. Les questions non traitées à la fin du
                temps comptent comme manquées.
              </p>
              <ChampsFiltres f={f} setF={setF} questions={questions} avecType={false} />
              <Bouton
                disabled={selection.length < 5}
                onClick={() =>
                  setLance({
                    questions: melanger(selection).slice(0, TAILLE_SERIE_CHRONO),
                    mode: 'chrono',
                    dureeMin: DUREE_SERIE_CHRONO_MIN,
                  })
                }
              >
                Lancer le chronomètre
              </Bouton>
            </Carte>
          ),
        },
        {
          id: 'erreurs',
          libelle: `Mes erreurs (${erreurs.length})`,
          contenu: (
            <Carte className="space-y-4">
              <p>
                Les questions dont ta dernière réponse était fausse ou incomplète. Une bonne réponse
                les retire de la liste.
              </p>
              {erreurs.length ? (
                <Bouton onClick={() => setLance({ questions: melanger(erreurs), mode: 'erreurs' })}>
                  Refaire mes {pluriel(erreurs.length, 'erreur')}
                </Bouton>
              ) : (
                <Avis genre="succes">Aucune erreur en attente.</Avis>
              )}
            </Carte>
          ),
        },
        {
          id: 'srs',
          libelle: `Révision espacée (${dues.length})`,
          contenu: (
            <Carte className="space-y-4">
              <p>
                Les questions déjà ratées reviennent à intervalles croissants (1 jour, 6 jours, puis
                de plus en plus espacés) tant que tu ne les maîtrises pas.
              </p>
              {dues.length ? (
                <Bouton onClick={() => setLance({ questions: dues.slice(0, 20), mode: 'srs' })}>
                  Réviser {pluriel(Math.min(20, dues.length), 'question')}
                </Bouton>
              ) : (
                <Avis genre="info">Rien à réviser aujourd’hui.</Avis>
              )}
            </Carte>
          ),
        },
      ]}
    />
  )
}

export default function PageQcm() {
  useTitre('QCM et quiz')
  const questions = useCollection('questions')
  const location = useLocation()
  const parCp = referentiel.competences
    .filter((c) => c.type === 'professionnelle')
    .map((c) => `${c.id} : ${questions.filter((q) => q.competences.includes(c.id)).length}`)
    .join(' · ')
  return (
    <>
      <EnTetePage
        titre="QCM et quiz"
        description={
          <>
            {pluriel(questions.length, 'question')} de 9 types, avec explication et critères du
            REAC. <span className="text-sm">({parCp})</span>
          </>
        }
      />
      <Contenu key={location.key} />
    </>
  )
}
