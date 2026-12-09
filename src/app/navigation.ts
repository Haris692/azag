import {
  BookOpen,
  BookText,
  Calculator,
  CalendarDays,
  ClipboardCheck,
  FileLock2,
  FileSpreadsheet,
  FolderHeart,
  GaugeCircle,
  GraduationCap,
  Headphones,
  House,
  ListChecks,
  Mail,
  Map as IconeCarte,
  MessagesSquare,
  Mic,
  NotebookPen,
  Scale,
  Settings,
  SquareStack,
  Sunrise,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import type { CompetenceId } from '@/schemas/common'

/** Phase livrée actuellement : les modules des phases suivantes affichent « bientôt ». */
export const PHASE_COURANTE = 0

export interface ModuleNav {
  id: string
  libelle: string
  chemin: string
  icone: LucideIcon
  groupe: GroupeId
  phase: number
  description: string
  competences: CompetenceId[]
  /** Simulateur plus confortable sur ordinateur (message non bloquant sur mobile). */
  ordinateur?: boolean
  /** Raccourci dans la barre du bas sur mobile. */
  mobile?: boolean
}

export const GROUPES = {
  suivi: 'Suivi',
  reviser: 'Réviser',
  ccp1: 'Mises en situation · CCP1',
  ccp2: 'Mises en situation · CCP2',
  examens: 'Examens et oral',
  ressources: 'Ressources',
} as const
export type GroupeId = keyof typeof GROUPES

export const MODULES: ModuleNav[] = [
  {
    id: 'accueil',
    libelle: 'Tableau de bord',
    chemin: '/',
    icone: House,
    groupe: 'suivi',
    phase: 0,
    mobile: true,
    competences: [],
    description:
      'Maîtrise par compétence et par critère, révisions du jour, compte à rebours et plan de révision.',
  },
  {
    id: 'couverture',
    libelle: 'Couverture du REAC',
    chemin: '/couverture',
    icone: GaugeCircle,
    groupe: 'suivi',
    phase: 0,
    competences: [],
    description:
      'Part du référentiel couverte par le contenu de l’app : critères, savoir-faire et savoirs.',
  },
  {
    id: 'erreurs',
    libelle: 'Carnet d’erreurs',
    chemin: '/erreurs',
    icone: TriangleAlert,
    groupe: 'suivi',
    phase: 1,
    competences: [],
    description:
      'Tout ce que tu rates revient ici et dans la révision espacée. Statistiques par compétence, critère et module.',
  },

  {
    id: 'glossaire',
    libelle: 'Glossaire',
    chemin: '/glossaire',
    icone: BookOpen,
    groupe: 'reviser',
    phase: 1,
    mobile: true,
    competences: ['CP1', 'CP2', 'CP3', 'CP4', 'CP5', 'CP6', 'CP7'],
    description:
      'Plus de 400 termes : définitions simple et « examen », décomposition, pièges, anglais, mini-jeux, terme du jour.',
  },
  {
    id: 'flashcards',
    libelle: 'Flashcards',
    chemin: '/flashcards',
    icone: SquareStack,
    groupe: 'reviser',
    phase: 1,
    mobile: true,
    competences: ['CP1', 'CP2', 'CP3', 'CP4', 'CP5', 'CP6', 'CP7'],
    description:
      'Révision espacée (SM-2) des termes et des questions ratées, en sessions courtes. Swipe et raccourcis clavier.',
  },
  {
    id: 'qcm',
    libelle: 'QCM et quiz',
    chemin: '/qcm',
    icone: ListChecks,
    groupe: 'reviser',
    phase: 1,
    mobile: true,
    competences: ['CP1', 'CP2', 'CP3', 'CP4', 'CP5', 'CP6', 'CP7'],
    description:
      'Plus de 300 questions de tous types, avec explication détaillée. Entraînement libre, série chronométrée, mes erreurs.',
  },

  {
    id: 'agenda',
    libelle: 'Agenda et rendez-vous',
    chemin: '/agenda',
    icone: CalendarDays,
    groupe: 'ccp1',
    phase: 2,
    ordinateur: true,
    competences: ['CP2'],
    description:
      'Planning multi-praticiens, contraintes, réorganisation, liste d’attente, répondeur et traçabilité.',
  },
  {
    id: 'accueil-patient',
    libelle: 'Accueil physique et téléphonique',
    chemin: '/accueil-patient',
    icone: MessagesSquare,
    groupe: 'ccp1',
    phase: 2,
    competences: ['CP1', 'CT1'],
    description:
      'Scénarios à embranchements, en français et en anglais, avec fiche « message téléphonique ».',
  },
  {
    id: 'oral',
    libelle: 'Mode oral',
    chemin: '/oral',
    icone: Mic,
    groupe: 'ccp1',
    phase: 2,
    competences: ['CP1', 'CT1'],
    description:
      'Le patient parle (synthèse vocale), tu réponds à voix haute, tu t’enregistres et tu te réécoutes.',
  },
  {
    id: 'dossier',
    libelle: 'Admission et dossier (DPI)',
    chemin: '/dossier',
    icone: FolderHeart,
    groupe: 'ccp1',
    phase: 3,
    ordinateur: true,
    competences: ['CP3', 'CP5', 'CT2'],
    description:
      'Identitovigilance, INS, doublons, pièces justificatives, numérisation et nommage.',
  },
  {
    id: 'facturation',
    libelle: 'Facturation et encaissement',
    chemin: '/facturation',
    icone: Calculator,
    groupe: 'ccp1',
    phase: 3,
    ordinateur: true,
    competences: ['CP3'],
    description:
      'Prise en charge, reste à charge, FSE, retours NOEMIE, mode dégradé, état de caisse.',
  },
  {
    id: 'courrier',
    libelle: 'Courrier et messagerie',
    chemin: '/courrier',
    icone: Mail,
    groupe: 'ccp1',
    phase: 3,
    ordinateur: true,
    competences: ['CP4', 'CT1'],
    description: 'Messagerie sécurisée, « quel canal ? », rédaction avec checklist, saisie rapide.',
  },

  {
    id: 'transcription',
    libelle: 'Transcription',
    chemin: '/transcription',
    icone: Headphones,
    groupe: 'ccp2',
    phase: 4,
    ordinateur: true,
    competences: ['CP6'],
    description:
      'Dictées avec pédale virtuelle, correction de reconnaissance vocale, mise en forme.',
  },
  {
    id: 'bureautique',
    libelle: 'Word et Excel',
    chemin: '/bureautique',
    icone: FileSpreadsheet,
    groupe: 'ccp2',
    phase: 4,
    ordinateur: true,
    competences: ['CT3', 'CP2', 'CP3', 'CP4', 'CP6'],
    description:
      'Énoncé à télécharger, exercice dans le vrai logiciel, réimport et correction automatique.',
  },
  {
    id: 'parcours',
    libelle: 'Parcours patient',
    chemin: '/parcours',
    icone: IconeCarte,
    groupe: 'ccp2',
    phase: 5,
    ordinateur: true,
    competences: ['CP5'],
    description:
      'Dossier « fil rouge » de la consultation au suivi : RCP, pré-admission, Cerfa, sortie, matériovigilance.',
  },
  {
    id: 'acces-dossier',
    libelle: 'Accès au dossier médical',
    chemin: '/acces-dossier',
    icone: FileLock2,
    groupe: 'ccp2',
    phase: 5,
    competences: ['CP7'],
    description:
      'Recevabilité, pièces, délais, modalités, frais et courrier de réponse, pour 8 demandeurs différents.',
  },
  {
    id: 'journee',
    libelle: 'Journée au travail',
    chemin: '/journee',
    icone: Sunrise,
    groupe: 'ccp2',
    phase: 5,
    ordinateur: true,
    competences: ['CP1', 'CP2', 'CP3', 'CP4', 'CP5', 'CP6', 'CP7'],
    description:
      'Une journée accélérée avec interruptions et priorités, puis un débrief par critère.',
  },

  {
    id: 'examens',
    libelle: 'Examens blancs',
    chemin: '/examens',
    icone: GraduationCap,
    groupe: 'examens',
    phase: 6,
    ordinateur: true,
    competences: ['CP1', 'CP2', 'CP3', 'CP4', 'CP5', 'CP6', 'CP7'],
    description:
      'Session du titre ou CCP seul, chronomètre strict, correction par critère du REAC.',
  },
  {
    id: 'preparation-oral',
    libelle: 'Préparation à l’oral',
    chemin: '/preparation-oral',
    icone: ClipboardCheck,
    groupe: 'examens',
    phase: 6,
    competences: [],
    description:
      'Entretien technique et entretien final : répétition, enregistrement, éléments attendus, pitch de 2 min.',
  },
  {
    id: 'dp',
    libelle: 'Dossier professionnel',
    chemin: '/dossier-professionnel',
    icone: NotebookPen,
    groupe: 'examens',
    phase: 6,
    competences: [],
    description:
      'Formulaire guidé par compétence, repérage des compétences sans exemple, export .docx.',
  },

  {
    id: 'referentiel',
    libelle: 'Référentiel (REAC)',
    chemin: '/referentiel',
    icone: BookText,
    groupe: 'ressources',
    phase: 0,
    competences: [],
    description:
      'Activités, compétences, critères de performance, savoir-faire, savoirs et épreuves.',
  },
  {
    id: 'reglementaire',
    libelle: 'Valeurs réglementaires',
    chemin: '/reglementaire',
    icone: Scale,
    groupe: 'ressources',
    phase: 0,
    competences: [],
    description:
      'Montants, taux et délais utilisés par l’app, avec leur source et leur date de vérification.',
  },
  {
    id: 'parametres',
    libelle: 'Paramètres',
    chemin: '/parametres',
    icone: Settings,
    groupe: 'ressources',
    phase: 0,
    competences: [],
    description: 'Thème, date d’examen, objectif, sauvegarde et restauration de ta progression.',
  },
]

export const disponible = (m: ModuleNav) => m.phase <= PHASE_COURANTE

export function moduleParChemin(chemin: string): ModuleNav | undefined {
  return MODULES.find((m) => m.chemin === chemin)
}
