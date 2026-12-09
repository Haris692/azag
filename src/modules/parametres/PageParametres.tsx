import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Download, HardDrive, RotateCcw, ShieldCheck, Upload } from 'lucide-react'
import { BasculeTheme } from '@/app/BasculeTheme'
import {
  PARAMETRES,
  ecrireParametre,
  ecrirePreferences,
  lirePreferences,
  useParametre,
} from '@/app/parametres'
import { CLE_THEME, useTheme, type Theme } from '@/app/theme'
import { useTitre } from '@/app/useTitre'
import { referentiel } from '@/data'
import { db, TABLES_DONNEES } from '@/db'
import { effacerProgression, exporterProgression, importerProgression } from '@/db/sauvegarde'
import { dateFichier, formaterOctets, telecharger } from '@/lib/fichiers'
import { Avis } from '@/ui/Avis'
import { Bouton } from '@/ui/Bouton'
import { Carte } from '@/ui/Carte'
import { ChampSelect, ChampTexte } from '@/ui/Champ'
import { Confirmation } from '@/ui/Confirmation'
import { EnTetePage } from '@/ui/EnTetePage'
import { useToasts } from '@/ui/toasts'

function Section({
  titre,
  description,
  children,
}: {
  titre: string
  description?: string
  children: React.ReactNode
}) {
  const id = useId()
  return (
    <section aria-labelledby={id}>
      <Carte className="space-y-4">
        <div>
          <h2 id={id} className="text-lg font-semibold">
            {titre}
          </h2>
          {description && <p className="text-sm texte-doux">{description}</p>}
        </div>
        {children}
      </Carte>
    </section>
  )
}

interface EtatStockage {
  utilise?: number
  quota?: number
  persistant?: boolean
}

async function lireStockage(): Promise<EtatStockage> {
  if (!('storage' in navigator)) return {}
  const [est, persistant] = await Promise.all([
    navigator.storage.estimate?.(),
    navigator.storage.persisted?.(),
  ])
  return { utilise: est?.usage, quota: est?.quota, persistant }
}

function useStockage() {
  const [etat, setEtat] = useState<EtatStockage>({})
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let actif = true
    void lireStockage().then((e) => {
      if (actif) setEtat(e)
    })
    return () => {
      actif = false
    }
  }, [version])
  return { ...etat, rafraichir: () => setVersion((v) => v + 1) }
}

export default function PageParametres() {
  useTitre('Paramètres')
  const afficher = useToasts((s) => s.afficher)
  const dateExamen = useParametre<string>(PARAMETRES.dateExamen, '')
  const objectif = useParametre<number>(PARAMETRES.objectifQuotidien, 20)
  const stockage = useStockage()

  const compte = useLiveQuery(async () => {
    const n = await Promise.all(TABLES_DONNEES.map((t) => db.table(t).count()))
    return { lignes: n.reduce((a, b) => a + b, 0), audio: await db.audio.count() }
  }, [])

  const [inclureAudio, setInclureAudio] = useState(false)
  const [mode, setMode] = useState<'remplacer' | 'fusionner'>('fusionner')
  const [fichier, setFichier] = useState<unknown>(null)
  const [nomFichier, setNomFichier] = useState('')
  const [confirmerImport, setConfirmerImport] = useState(false)
  const [confirmerRaz, setConfirmerRaz] = useState(false)
  const [erreurImport, setErreurImport] = useState('')
  const inputFichier = useRef<HTMLInputElement>(null)

  const exporter = async () => {
    const s = await exporterProgression(db, { inclureAudio, preferences: lirePreferences() })
    telecharger(
      `sama-trainer-sauvegarde-${dateFichier()}.json`,
      JSON.stringify(s, null, 1),
      'application/json',
    )
    afficher({
      genre: 'succes',
      message: 'Sauvegarde téléchargée. Garde-la en lieu sûr (elle contient ta progression).',
    })
  }

  const choisirFichier = async (e: ChangeEvent<HTMLInputElement>) => {
    setErreurImport('')
    const f = e.target.files?.[0]
    if (!f) return
    try {
      setFichier(JSON.parse(await f.text()))
      setNomFichier(f.name)
      setConfirmerImport(true)
    } catch {
      setErreurImport('Ce fichier n’est pas un fichier JSON lisible.')
    } finally {
      e.target.value = ''
    }
  }

  const importer = async () => {
    try {
      const r = await importerProgression(db, fichier, mode)
      ecrirePreferences(r.preferences)
      const theme = r.preferences[CLE_THEME]
      if (theme) useTheme.getState().choisir(theme as Theme)
      afficher({
        genre: 'succes',
        message: `Progression restaurée : ${r.lignes} élément(s)${r.audio ? `, ${r.audio} enregistrement(s)` : ''}.`,
      })
      stockage.rafraichir()
    } catch (err) {
      setErreurImport((err as Error).message)
    } finally {
      setFichier(null)
    }
  }

  const reinitialiser = async () => {
    await effacerProgression(db)
    afficher({ genre: 'succes', message: 'Progression effacée sur cet appareil.' })
    stockage.rafraichir()
  }

  const demanderPersistance = async () => {
    const ok = await navigator.storage?.persist?.()
    stockage.rafraichir()
    afficher({
      genre: ok ? 'succes' : 'info',
      message: ok
        ? 'Stockage protégé : le navigateur ne l’effacera pas pour libérer de la place.'
        : 'Le navigateur a refusé pour l’instant. Installer l’app sur l’écran d’accueil aide souvent. Pense à exporter régulièrement.',
    })
  }

  return (
    <>
      <EnTetePage
        titre="Paramètres"
        description="Affichage, examen, sauvegarde et restauration de ta progression."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Section titre="Affichage">
          <BasculeTheme />
        </Section>

        <Section
          titre="Mon examen"
          description="Sert au compte à rebours et au plan de révision du tableau de bord."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <ChampTexte
              libelle="Date de mon épreuve"
              type="date"
              value={dateExamen}
              onChange={(e) => void ecrireParametre(PARAMETRES.dateExamen, e.target.value)}
            />
            <ChampSelect
              libelle="Objectif quotidien"
              value={String(objectif)}
              onChange={(e) =>
                void ecrireParametre(PARAMETRES.objectifQuotidien, Number(e.target.value))
              }
              options={[10, 20, 30, 50].map((n) => ({
                valeur: String(n),
                libelle: `${n} cartes ou questions`,
              }))}
            />
          </div>
        </Section>

        <Section
          titre="Sauvegarder ma progression"
          description="Exporte tout dans un fichier JSON : résultats, révisions, brouillons, fiches du dossier professionnel, paramètres."
        >
          <p className="text-sm">
            Sur cet appareil : <strong>{compte?.lignes ?? 0}</strong> élément(s) enregistré(s)
            {compte?.audio ? `, ${compte.audio} enregistrement(s) audio` : ''}.
          </p>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={inclureAudio}
              onChange={(e) => setInclureAudio(e.target.checked)}
              className="size-4 accent-marque-700"
            />
            Inclure les enregistrements audio (fichier plus lourd)
          </label>
          <Bouton
            onClick={() => void exporter()}
            icone={<Download aria-hidden className="size-4" />}
          >
            Exporter ma progression
          </Bouton>
        </Section>

        <Section
          titre="Restaurer une sauvegarde"
          description="Récupère ta progression sur un autre appareil ou après un nettoyage du navigateur."
        >
          <fieldset className="space-y-1 text-sm">
            <legend className="mb-1 font-medium">Que faire de la progression actuelle ?</legend>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="mode-import"
                checked={mode === 'fusionner'}
                onChange={() => setMode('fusionner')}
                className="size-4 accent-marque-700"
              />
              La compléter avec la sauvegarde
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="mode-import"
                checked={mode === 'remplacer'}
                onChange={() => setMode('remplacer')}
                className="size-4 accent-marque-700"
              />
              La remplacer entièrement par la sauvegarde
            </label>
          </fieldset>
          <input
            ref={inputFichier}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => void choisirFichier(e)}
            aria-label="Fichier de sauvegarde"
            data-testid="import-fichier"
          />
          <Bouton
            variante="secondaire"
            onClick={() => inputFichier.current?.click()}
            icone={<Upload aria-hidden className="size-4" />}
          >
            Choisir un fichier de sauvegarde
          </Bouton>
          {erreurImport && <Avis genre="erreur">{erreurImport}</Avis>}
        </Section>

        <Section titre="Stockage et confidentialité">
          <div className="flex items-start gap-3 text-sm">
            <ShieldCheck
              aria-hidden
              className="mt-0.5 size-5 shrink-0 text-marque-700 dark:text-marque-300"
            />
            <p>
              Aucun compte, aucun suivi, aucune statistique d’usage : tout reste dans ce navigateur.
              Si tu effaces les données du site, ta progression disparaît : exporte-la
              régulièrement.
            </p>
          </div>
          <div className="flex items-start gap-3 text-sm">
            <HardDrive aria-hidden className="mt-0.5 size-5 shrink-0 texte-doux" />
            <p>
              {stockage.utilise !== undefined
                ? `${formaterOctets(stockage.utilise)} utilisés`
                : 'Espace utilisé inconnu'}
              {stockage.quota ? ` sur ${formaterOctets(stockage.quota)} disponibles` : ''}.{' '}
              {stockage.persistant
                ? 'Stockage protégé contre l’effacement automatique.'
                : 'Stockage non protégé.'}
            </p>
          </div>
          {!stockage.persistant && 'storage' in navigator && (
            <Bouton variante="secondaire" onClick={() => void demanderPersistance()}>
              Protéger mon stockage
            </Bouton>
          )}
        </Section>

        <Section
          titre="Recommencer à zéro"
          description="Efface toute ta progression sur cet appareil. Le contenu de l’app reste disponible."
        >
          <Bouton
            variante="danger"
            onClick={() => setConfirmerRaz(true)}
            icone={<RotateCcw aria-hidden className="size-4" />}
          >
            Effacer ma progression
          </Bouton>
        </Section>

        <Section titre="À propos">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="texte-doux">Version</dt>
            <dd>{__APP_VERSION__}</dd>
            <dt className="texte-doux">Référentiel</dt>
            <dd>
              REAC {referentiel.meta.codeTitre} {referentiel.meta.reac.version}, RNCP{' '}
              {referentiel.meta.rncp}
            </dd>
          </dl>
          <p className="text-xs texte-doux">
            Outil d’entraînement personnel, non officiel. Toutes les structures, personnes et
            données de patients sont fictives. Les logiciels cités (AgendaSanté, DPI Horizon,
            FactuVital, MessSanté Pro) sont inventés.
          </p>
        </Section>
      </div>

      <Confirmation
        ouvert={confirmerImport}
        titre="Restaurer cette sauvegarde ?"
        libelleConfirmer={
          mode === 'remplacer' ? 'Remplacer ma progression' : 'Compléter ma progression'
        }
        danger={mode === 'remplacer'}
        onConfirmer={() => void importer()}
        onFermer={() => setConfirmerImport(false)}
      >
        <p>Fichier : {nomFichier}</p>
        <p>
          {mode === 'remplacer'
            ? 'Ta progression actuelle sera effacée puis remplacée par celle de la sauvegarde.'
            : 'Les éléments de la sauvegarde seront ajoutés ; à identifiant égal, la sauvegarde l’emporte.'}
        </p>
      </Confirmation>
      <Confirmation
        ouvert={confirmerRaz}
        titre="Effacer toute ta progression ?"
        libelleConfirmer="Tout effacer"
        danger
        onConfirmer={() => void reinitialiser()}
        onFermer={() => setConfirmerRaz(false)}
      >
        <p>
          Cette action est définitive. Exporte d’abord une sauvegarde si tu veux pouvoir revenir en
          arrière.
        </p>
      </Confirmation>
    </>
  )
}
