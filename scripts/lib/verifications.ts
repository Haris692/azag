import { versItemCouvrant } from '../../src/content/collections'
import { calculerCouverture, type ItemCouvrant } from '../../src/engine/coverage'
import { ErreurFormule, evaluer } from '../../src/engine/formule'
import { MOTIF_CHIFFRE_EN_DUR, variablesCitees } from '../../src/engine/modele'
import { indexer, referencesCitees } from '../../src/engine/reglementaire'
import type { Question, SousQuestion } from '../../src/schemas/questions'
import type { Chargement } from './charger'

function chaines(v: unknown, out: string[] = [], sauf: readonly string[] = []): string[] {
  if (typeof v === 'string') out.push(v)
  else if (Array.isArray(v)) v.forEach((x) => chaines(x, out, sauf))
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) if (!sauf.includes(k)) chaines(x, out, sauf)
  }
  return out
}

/** Forme normalisée d'un terme (doublons du glossaire). */
export function normaliserTerme(t: string): string {
  return t
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Variables citées et formules évaluables, pour une question et ses sous-questions. */
function verifierQuestion(
  q: Question | SousQuestion,
  ou: string,
  reg: ReturnType<typeof indexer>,
  heritees: Record<string, number>,
  erreurs: string[],
) {
  const variables = { ...heritees, ...q.variables }
  const textes = chaines(q, [], ['questions', 'source'])
  for (const t of textes) {
    for (const v of variablesCitees(t))
      if (!(v in variables)) erreurs.push(`${ou} : variable inconnue « {{var:${v}}} »`)
  }
  if (q.type === 'calcul') {
    try {
      evaluer(q.formule, { variables, reg })
    } catch (e) {
      erreurs.push(
        `${ou} : formule invalide (${e instanceof ErreurFormule ? e.message : String(e)})`,
      )
    }
  }
  if (q.type === 'mini-cas') {
    for (const sq of q.questions) verifierQuestion(sq, `${ou} › ${sq.id}`, reg, variables, erreurs)
  }
}

/** Contenus pédagogiques sous la forme attendue par le calcul de couverture. */
export function itemsCouvrants(ch: Chargement): ItemCouvrant[] {
  return Object.values(ch.contenu).flatMap((liste) =>
    liste.map(({ collection, data }) => versItemCouvrant(collection, data)),
  )
}

/** Vérifications croisées entre fichiers (identifiants, références, liens). */
export function verifierReferences(ch: Chargement): string[] {
  const erreurs: string[] = []
  const reg = indexer(ch.reglementaire)
  const ids = new Map<string, string>()
  const glossaire = new Set(ch.contenu.glossaire.map((t) => t.data.id))
  const patients = new Set(ch.patients.map((p) => p.id))
  const structures = new Map(ch.structures.structures.map((s) => [s.id, s]))
  const criteres = new Set(ch.referentiel.competences.flatMap((c) => c.criteres.map((cr) => cr.id)))

  const termesVus = new Map<string, string>()
  for (const { data, fichier } of ch.contenu.glossaire) {
    const n = normaliserTerme(data.terme)
    const deja = termesVus.get(n)
    if (deja)
      erreurs.push(`${fichier} (${data.id}) : terme « ${data.terme} » déjà défini (${deja})`)
    termesVus.set(n, data.id)
  }

  const patientsVus = new Set<string>()
  for (const p of ch.patients) {
    if (patientsVus.has(p.id)) erreurs.push(`patients : identifiant en double « ${p.id} »`)
    patientsVus.add(p.id)
  }

  for (const liste of Object.values(ch.contenu)) {
    for (const { collection, fichier, data } of liste) {
      const ou = `${fichier} (${data.id})`
      const deja = ids.get(data.id)
      if (deja) erreurs.push(`${ou} : identifiant déjà utilisé dans ${deja}`)
      ids.set(data.id, fichier)

      for (const s of chaines(data, [], ['source', 'formule'])) {
        for (const r of referencesCitees(s)) {
          if (!reg.has(r)) erreurs.push(`${ou} : valeur réglementaire inconnue « ${r} »`)
        }
        const sansReferences = s
          .replace(/\{\{(reg|var):[a-zA-Z0-9.-]+\}\}/g, '')
          // nom propre d'un dispositif, pas un taux : autorisé tel quel
          .replace(/100\s?%\s?Santé/g, '')
        const m = MOTIF_CHIFFRE_EN_DUR.exec(sansReferences)
        if (m) {
          erreurs.push(
            `${ou} : montant ou pourcentage écrit en dur « ${m[0].trim()} » : cite {{reg:…}} ou {{var:…}}`,
          )
        }
      }
      if (collection === 'questions' && 'enonce' in data)
        verifierQuestion(data as Question, ou, reg, {}, erreurs)

      if (collection === 'glossaire' && 'lies' in data) {
        for (const l of data.lies)
          if (!glossaire.has(l)) erreurs.push(`${ou} : terme lié inconnu « ${l} »`)
      }
      if ('glossaire' in data && Array.isArray(data.glossaire)) {
        for (const g of data.glossaire)
          if (!glossaire.has(g)) erreurs.push(`${ou} : terme du glossaire inconnu « ${g} »`)
      }
      if ('structureId' in data) {
        const st = structures.get(data.structureId)
        if (!st) erreurs.push(`${ou} : structure inconnue « ${data.structureId} »`)
        if ('patientId' in data && data.patientId && !patients.has(data.patientId)) {
          erreurs.push(`${ou} : patient inconnu « ${data.patientId} »`)
        }
        if (collection === 'scenarios-accueil' && 'noeuds' in data) {
          for (const n of Object.values(data.noeuds)) {
            for (const c of n.choix) {
              for (const e of c.effets)
                if (!criteres.has(e.critere))
                  erreurs.push(`${ou} : critère inconnu « ${e.critere} »`)
            }
          }
        }
        if (collection === 'scenarios-agenda' && 'objectifs' in data && st) {
          const praticiens = new Set(st.praticiens.map((p) => p.id))
          const types = new Set(st.typesRdv.map((t) => t.id))
          for (const r of data.planningInitial) {
            if (!praticiens.has(r.praticienId))
              erreurs.push(`${ou} : praticien inconnu « ${r.praticienId} »`)
            if (!types.has(r.typeRdvId))
              erreurs.push(`${ou} : type de RDV inconnu « ${r.typeRdvId} »`)
            if (!patients.has(r.patientId))
              erreurs.push(`${ou} : patient inconnu « ${r.patientId} »`)
          }
          for (const d of data.demandes)
            if (!patients.has(d.patientId))
              erreurs.push(`${ou} : patient inconnu « ${d.patientId} »`)
          for (const o of data.objectifs) {
            if (!criteres.has(o.critere)) erreurs.push(`${ou} : critère inconnu « ${o.critere} »`)
            if ('praticienIds' in o)
              for (const p of o.praticienIds)
                if (!praticiens.has(p)) erreurs.push(`${ou} : praticien inconnu « ${p} »`)
            if ('typeRdvId' in o && !types.has(o.typeRdvId))
              erreurs.push(`${ou} : type de RDV inconnu « ${o.typeRdvId} »`)
            if ('typesRdvDansLOrdre' in o)
              for (const t of o.typesRdvDansLOrdre)
                if (!types.has(t)) erreurs.push(`${ou} : type de RDV inconnu « ${t} »`)
          }
        }
      }
    }
  }

  erreurs.push(...calculerCouverture(ch.referentiel, itemsCouvrants(ch)).erreurs)
  return erreurs
}
