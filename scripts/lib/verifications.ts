import { versItemCouvrant } from '../../src/content/collections'
import { calculerCouverture, type ItemCouvrant } from '../../src/engine/coverage'
import { indexer, referencesCitees } from '../../src/engine/reglementaire'
import type { Chargement } from './charger'

function chaines(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v)
  else if (Array.isArray(v)) v.forEach((x) => chaines(x, out))
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => chaines(x, out))
  return out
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

      for (const s of chaines(data)) {
        for (const r of referencesCitees(s)) {
          if (!reg.has(r)) erreurs.push(`${ou} : valeur réglementaire inconnue « ${r} »`)
        }
      }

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
