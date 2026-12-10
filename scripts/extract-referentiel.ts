/**
 * Extraction du REAC TP-00057 v09 (PDF) vers src/data/referentiel.json.
 *
 * Outil de maintenance, lancé à la main (« npm run referentiel:extract ») quand le REAC change
 * ou quand le centre de formation fournit sa propre version (elle fait foi) :
 *   npm run referentiel:extract -- chemin/vers/REAC.pdf
 * Nécessite pdftotext (poppler-utils). Le JSON produit est versionné et relu à la main.
 *
 * Le REAC liste, pour chaque compétence, quatre blocs séparés par une ligne vide :
 * savoir-faire techniques, organisationnels, relationnels, puis savoirs (« Connaissance… »).
 * Les sauts de page ne séparent pas les blocs : on les neutralise avant le découpage.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const PDF = resolve(
  ROOT,
  process.argv[2] ?? 'docs/referentiel/REAC_SAMA_TP-00057_v09_2025-06-10.pdf',
)
const OUT = resolve(ROOT, 'src/data/referentiel.json')

const PAGE_BREAK = '\u0000PB'
/** Saut de page précédé d'au moins une ligne vide (frontière possible, mais peut-être simple marge). */
const PAGE_BREAK_APRES_VIDE = '\u0000PBV'
const estSaut = (l: string) => l === PAGE_BREAK || l === PAGE_BREAK_APRES_VIDE

// ---------------------------------------------------------------------------
// Lecture et nettoyage
// ---------------------------------------------------------------------------

function lirePdf(path: string): string {
  return execFileSync('pdftotext', ['-layout', path, '-'], { encoding: 'utf8' })
}

/** Retire les en-têtes et pieds de page ; marque chaque saut de page. */
function nettoyer(raw: string): string[] {
  const out: string[] = []
  for (const line of raw.replace(/\f/g, '\n' + PAGE_BREAK + '\n').split('\n')) {
    if (/^\s*SIGLE\s+Type de document/.test(line)) continue
    if (/^\s*SAMA\s+REAC\s+TP-00057/.test(line)) continue
    out.push(line.replace(/\s+$/, ''))
  }
  // Supprime les lignes vides qui encadrent un saut de page (marges de bas de page).
  const res: string[] = []
  for (let i = 0; i < out.length; i++) {
    const l = out[i] ?? ''
    if (l === PAGE_BREAK) {
      let vide = false
      while (res.length && (res[res.length - 1] ?? '').trim() === '') {
        res.pop()
        vide = true
      }
      res.push(vide ? PAGE_BREAK_APRES_VIDE : PAGE_BREAK)
      while (i + 1 < out.length && (out[i + 1] ?? '').trim() === '') i++
      continue
    }
    res.push(l)
  }
  return res
}

const estSuite = (l: string) => /^[a-zà-ÿœ(]/.test(l) || /^[«»"…]/.test(l)

/** Fusionne les lignes de continuation (ligne qui commence en minuscule ou par une parenthèse). */
function fusionnerItems(lines: string[]): string[] {
  const items: string[] = []
  for (const raw of lines) {
    const l = raw.trim()
    if (!l || estSaut(l)) continue
    const prev = items[items.length - 1]
    if (prev !== undefined && estSuite(l)) {
      items[items.length - 1] = prev.endsWith('-') ? prev + l : `${prev} ${l}`
    } else {
      items.push(l)
    }
  }
  return items
}

/** Transforme un bloc de lignes en paragraphe (gère les mots coupés en fin de ligne). */
function paragraphe(lines: string[]): string {
  const paras: string[] = []
  let cur = ''
  for (const raw of lines) {
    const l = raw.trim()
    if (estSaut(raw)) continue
    if (!l) {
      if (cur) paras.push(cur)
      cur = ''
      continue
    }
    if (!cur) cur = l
    else if (cur.endsWith('-') && /^[a-zà-ÿ]/.test(l)) cur += l
    else cur += ' ' + l
  }
  if (cur) paras.push(cur)
  return paras
    .join('\n\n')
    .replace(/ERP-\s*Enterprise/g, 'ERP - Enterprise') // césure du PDF : « type ERP - Enterprise resource planning »
    .replace(/\s+([,.])(?=\s|$)/g, '$1')
    .replace(/\s{2,}/g, ' ')
}

function slug(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, ' ')
    .replace(/ressource planning/g, 'resource planning') // coquille du REAC (CP5)
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function entre(lines: string[], debut: RegExp, fin: RegExp, from = 0): [string[], number] {
  const i = lines.findIndex((l, k) => k >= from && debut.test(l))
  if (i < 0) throw new Error(`Introuvable : ${debut}`)
  const j = lines.findIndex((l, k) => k > i && fin.test(l))
  if (j < 0) throw new Error(`Fin introuvable après ${debut} : ${fin}`)
  return [lines.slice(i + 1, j), j]
}

// ---------------------------------------------------------------------------
// Correspondance avec le Référentiel d'évaluation (RE v09 du 06/06/2025, § 3.2)
// Saisie à la main : le tableau du RE n'est pas exploitable automatiquement.
// ---------------------------------------------------------------------------

type CorrespondanceRE = { grille: boolean; libelle?: string; remarque?: string }
const RE_CRITERES: Record<string, CorrespondanceRE> = {
  'CP1.CR1': {
    grille: true,
    libelle: 'Les procédures d’accueil et les règles d’identitovigilance sont respectées',
    remarque:
      'Le RE ne cite pas le secret professionnel et médical ni la confidentialité dans ce critère ; ils restent exigés par le REAC et par les compétences transversales.',
  },
  'CP3.CR1': {
    grille: true,
    libelle: 'Les procédures internes et les règles d’identitovigilance sont respectées',
    remarque: 'Le RE fusionne les deux premiers critères du REAC (CP3.CR1 et CP3.CR2).',
  },
  'CP3.CR2': {
    grille: true,
    libelle: 'Les procédures internes et les règles d’identitovigilance sont respectées',
    remarque: 'Le RE fusionne les deux premiers critères du REAC (CP3.CR1 et CP3.CR2).',
  },
  'CP3.CR3': { grille: true, libelle: 'Les éléments collectés sont fiables' },
  'CP3.CR4': {
    grille: false,
    remarque:
      'Absent de la grille du RE. L’entretien technique porte notamment sur « des aspects non évalués de la compétence Réaliser la prise en charge administrative et financière du patient ».',
  },
  'CP6.CR5': {
    grille: true,
    libelle: 'Les procédures sont respectées',
    remarque: 'Le RE ne mentionne pas les délais dans ce critère.',
  },
  'CP6.CR6': {
    grille: false,
    remarque:
      'Absent de la grille du RE, mais exigé par le REAC (description de CP6 : « Prévenir le professionnel de santé en cas d’erreur détectée »).',
  },
}

/** Modalités cochées dans le tableau du RE § 3.2 (par compétence). */
const RE_MODALITES: Record<string, { msp: boolean; entretienTechnique: boolean }> = {
  CP1: { msp: true, entretienTechnique: false },
  CP2: { msp: true, entretienTechnique: true },
  CP3: { msp: true, entretienTechnique: true },
  CP4: { msp: true, entretienTechnique: true },
  CP5: { msp: true, entretienTechnique: true },
  CP6: { msp: true, entretienTechnique: true },
  CP7: { msp: true, entretienTechnique: true },
}

// ---------------------------------------------------------------------------
// Extraction
// ---------------------------------------------------------------------------

type Element = { id: string; libelle: string; cle: string }

function elements(prefix: string, libelles: string[]): Element[] {
  const vus = new Set<string>()
  const res: Element[] = []
  for (const libelle of libelles) {
    const cle = slug(libelle)
    if (vus.has(cle)) {
      remarques.push(`${prefix} : doublon retiré dans le REAC (« ${libelle} »).`)
      continue
    }
    vus.add(cle)
    res.push({ id: `${prefix}${res.length + 1}`, libelle, cle })
  }
  return res
}

const remarques: string[] = []

function extraireCP(lines: string[], n: number, debut: number) {
  const titreIdx = lines.findIndex(
    (l, k) => k >= debut && new RegExp(`FICHE COMPÉTENCE PROFESSIONNELLE N° ${n}\\b`).test(l),
  )
  const [titre] = entre(
    lines,
    /FICHE COMPÉTENCE PROFESSIONNELLE/,
    /Description de la compétence/,
    titreIdx,
  )
  const [desc] = entre(
    lines,
    /Description de la compétence/,
    /Contexte\(s\) professionnel/,
    titreIdx,
  )
  const [ctx] = entre(lines, /Contexte\(s\) professionnel/, /Critères de performance/, titreIdx)
  const [crit] = entre(
    lines,
    /Critères de performance/,
    /Savoir-faire techniques, savoir-faire/,
    titreIdx,
  )
  const [sf, fin] = entre(
    lines,
    /Savoir-faire techniques, savoir-faire/,
    /FICHE COMPÉTENCE PROFESSIONNELLE N°|FICHE DES COMPÉTENCES TRANSVERSALES/,
    titreIdx,
  )

  // Découpage en items avec frontières : une ligne vide est une frontière « franche » ;
  // une ligne vide collée à un saut de page est une frontière « douteuse » (marge de bas de page).
  type Item = { texte: string; frontiereAvant: 'aucune' | 'franche' | 'douteuse' }
  const items: Item[] = []
  let frontiere: Item['frontiereAvant'] = 'aucune'
  let vuVide = false
  for (const l of sf) {
    if (estSaut(l)) {
      if (l === PAGE_BREAK_APRES_VIDE || vuVide) frontiere = 'douteuse'
      continue
    }
    if (l.trim() === '') {
      vuVide = true
      if (frontiere === 'aucune') frontiere = 'franche'
      continue
    }
    const t = l.trim()
    const prev = items[items.length - 1]
    if (prev && estSuite(t)) {
      prev.texte = prev.texte.endsWith('-') ? prev.texte + t : `${prev.texte} ${t}`
    } else {
      items.push({ texte: t, frontiereAvant: items.length ? frontiere : 'aucune' })
    }
    frontiere = 'aucune'
    vuVide = false
  }
  const savoirs = items.filter((it) => it.texte.startsWith('Connaissance')).map((it) => it.texte)
  const sfItems = items.filter((it) => !it.texte.startsWith('Connaissance'))
  // Savoir-faire techniques : jusqu'à la première frontière.
  const finTech = sfItems.findIndex((it, k) => k > 0 && it.frontiereAvant !== 'aucune')
  // Savoir-faire relationnels : commencent toujours par « Adapter sa… » ou « Communiquer avec… ».
  const debutRel = sfItems.findIndex(
    (it, k) => k > finTech && /^(Adapter sa|Communiquer avec)/.test(it.texte),
  )
  if (finTech < 1 || debutRel <= finTech) {
    throw new Error(`CP${n} : découpage des savoir-faire impossible, vérifier à la main.`)
  }
  if (sfItems[debutRel]?.frontiereAvant === 'aucune') {
    throw new Error(
      `CP${n} : « ${sfItems[debutRel]?.texte} » ne suit aucune ligne vide, vérifier à la main.`,
    )
  }
  const sfBlocs = [
    sfItems.slice(0, finTech).map((it) => it.texte),
    sfItems.slice(finTech, debutRel).map((it) => it.texte),
    sfItems.slice(debutRel).map((it) => it.texte),
  ]
  const douteuses = sfItems.filter(
    (it, k) => it.frontiereAvant === 'douteuse' && k !== debutRel && k !== finTech,
  )
  for (const d of douteuses)
    console.log(`(info) CP${n} : saut de page ignoré avant « ${d.texte} » (même bloc).`)
  const id = `CP${n}`
  const criteres = fusionnerItems(crit).map((libelle, i) => {
    const cid = `${id}.CR${i + 1}`
    return { id: cid, libelle, re: RE_CRITERES[cid] ?? { grille: true } }
  })
  return {
    fin,
    cp: {
      id,
      numero: n,
      type: 'professionnelle' as const,
      activite: n <= 4 ? 'AT1' : 'AT2',
      intitule: paragraphe(titre),
      description: paragraphe(desc),
      contexte: paragraphe(ctx),
      evaluationRE: RE_MODALITES[id],
      criteres,
      sfTechniques: elements(`${id}.SFT`, sfBlocs[0] ?? []),
      sfOrganisationnels: elements(`${id}.SFO`, sfBlocs[1] ?? []),
      sfRelationnels: elements(`${id}.SFR`, sfBlocs[2] ?? []),
      savoirs: elements(`${id}.SAV`, savoirs),
    },
  }
}

function extraireCT(lines: string[]) {
  const debut = lines.findIndex((l) => /FICHE DES COMPÉTENCES TRANSVERSALES/.test(l))
  const fin = lines.findIndex((l, k) => k > debut && /^\s*Glossaire technique\s*$/.test(l))
  const bloc = lines.slice(debut + 1, fin)
  const titres = [
    'Communiquer',
    'Respecter des règles et des procédures',
    'Mobiliser les environnements numériques',
  ]
  return titres.map((titre, i) => {
    const s = bloc.findIndex((l) => l.trim() === titre)
    const e =
      i + 1 < titres.length ? bloc.findIndex((l) => l.trim() === titres[i + 1]) : bloc.length
    const part = bloc.slice(s + 1, e)
    const [desc] = entre(part, /Description de la compétence/, /Critères de performance/)
    const ci = part.findIndex((l) => /Critères de performance/.test(l))
    const id = `CT${i + 1}`
    return {
      id,
      numero: i + 1,
      type: 'transversale' as const,
      activite: null,
      intitule: titre,
      description: paragraphe(desc),
      contexte: '',
      evaluationRE: { msp: true, entretienTechnique: true },
      criteres: fusionnerItems(part.slice(ci + 1)).map((libelle, k) => ({
        id: `${id}.CR${k + 1}`,
        libelle,
        re: {
          grille: false,
          remarque:
            'Compétence transversale évaluée au travers des compétences professionnelles (RE § 3.3).',
        },
      })),
      sfTechniques: [],
      sfOrganisationnels: [],
      sfRelationnels: [],
      savoirs: [],
    }
  })
}

function extraireAT(lines: string[], n: 1 | 2) {
  const i = lines.findIndex((l) => new RegExp(`FICHE ACTIVITÉ TYPE N° ${n}\\b`).test(l))
  const [titre] = entre(
    lines,
    /FICHE ACTIVITÉ TYPE/,
    /Définition, description de l’activité type/,
    i,
  )
  const [desc] = entre(
    lines,
    /Définition, description de l’activité type/,
    /Réglementation d’activités/,
    i,
  )
  return {
    id: `AT${n}`,
    ccp: `CCP${n}`,
    numero: n,
    intitule: paragraphe(titre),
    description: paragraphe(desc),
    competences: n === 1 ? ['CP1', 'CP2', 'CP3', 'CP4'] : ['CP5', 'CP6', 'CP7'],
    transversales: ['CT1', 'CT2', 'CT3'],
  }
}

function extraireEmploi(lines: string[]) {
  const [def] = entre(
    lines,
    /Définition de l’emploi type et des conditions d’exercice/,
    /Secteurs d’activité et types d’emplois/,
  )
  const [sect] = entre(
    lines,
    /Secteurs d’activité et types d’emplois/,
    /Réglementation d’activités/,
  )
  const tirets = fusionnerItems(sect.filter((l) => !/^\s*$/.test(l)))
    .filter((l) => l.startsWith('-'))
    .map((l) => l.replace(/^-\s*/, ''))
  return {
    definition: paragraphe(def),
    secteurs: tirets
      .filter((l) => /^les /i.test(l))
      .map((l) => l.charAt(0).toUpperCase() + l.slice(1)),
    typesEmplois: tirets.filter((l) => !/^les /i.test(l)),
  }
}

function extraireGlossaire(lines: string[]) {
  const debut = lines.findIndex((l) => /^\s*Glossaire technique\s*$/.test(l))
  const fin = lines.findIndex((l, k) => k > debut && /^\s*Glossaire du REAC\s*$/.test(l))
  const res: { terme: string; definition: string }[] = []
  let cur: { terme: string; lignes: string[] } | null = null
  for (const l of lines.slice(debut + 1, fin)) {
    if (estSaut(l) || !l.trim()) continue
    if (/^\S/.test(l)) {
      if (cur) res.push({ terme: cur.terme, definition: paragraphe(cur.lignes) })
      cur = { terme: l.trim(), lignes: [] }
    } else cur?.lignes.push(l)
  }
  if (cur) res.push({ terme: cur.terme, definition: paragraphe(cur.lignes) })
  return res
}

// ---------------------------------------------------------------------------

const raw = lirePdf(PDF)
const lines = nettoyer(raw)

const professionnelles = []
let pos = 0
for (let n = 1; n <= 7; n++) {
  const { cp, fin } = extraireCP(lines, n, pos)
  professionnelles.push(cp)
  pos = fin
}

const referentiel = {
  meta: {
    titre: 'Secrétaire assistant médico-administratif',
    sigle: 'SAMA',
    codeTitre: 'TP-00057',
    millesime: '09',
    niveau: 4,
    rncp: 'RNCP40800',
    rome: 'M1609',
    nsf: '324 - Secrétariat, bureautique',
    arrete: '2025-06-02',
    parutionJO: '2025-06-06',
    dateEffet: '2025-09-01',
    reac: {
      version: '09',
      dateValidation: '2025-06-10',
      sha256: createHash('sha256').update(readFileSync(PDF)).digest('hex'),
    },
    re: { version: '09', dateValidation: '2025-06-06' },
    sources: [
      {
        libelle: 'Ministère du Travail — titres professionnels',
        url: 'https://travail-emploi.gouv.fr/',
      },
      {
        libelle: 'Fiche RNCP 40800 (France Compétences)',
        url: 'https://www.francecompetences.fr/recherche/rncp/40800/',
      },
      {
        libelle: 'Copie du REAC v09',
        url: 'https://www.archi-med.fr/wp-content/uploads/2025/07/REAC_SAMA_V09_10062025-1.pdf',
      },
      {
        libelle: 'Copie du REAC et du RE v09',
        url: 'https://www.afbb-paris.com/formations/secretaire-medicale/referentiel.pdf',
      },
    ],
    extraitLe: new Date().toISOString().slice(0, 10),
    remarques,
  },
  emploi: extraireEmploi(lines),
  activites: [extraireAT(lines, 1), extraireAT(lines, 2)],
  competences: [...professionnelles, ...extraireCT(lines)],
  glossaireREAC: extraireGlossaire(lines),
}

writeFileSync(OUT, JSON.stringify(referentiel, null, 2) + '\n')

const resume = referentiel.competences.map(
  (c) =>
    `${c.id} ${c.criteres.length} CR · ${c.sfTechniques.length} SFT · ${c.sfOrganisationnels.length} SFO · ${c.sfRelationnels.length} SFR · ${c.savoirs.length} SAV`,
)
console.log(resume.join('\n'))
console.log(`Glossaire REAC : ${referentiel.glossaireREAC.length} termes`)
if (remarques.length) console.log('Remarques :\n- ' + remarques.join('\n- '))
console.log(`→ ${OUT}`)
