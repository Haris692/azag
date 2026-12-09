# Contenu à vérifier

> Fichier généré par `npm run rapports` : ne pas modifier à la main.
> À relire avec ta formatrice. Une fois un point confirmé sur une source officielle, passe `aVerifier` à `false`, mets à jour `verifieLe` et la source, puis relance `npm run rapports`.

## Valeurs réglementaires (src/data/reglementaire.json) — 7 à vérifier

| Identifiant | Libellé | Valeur actuelle | Source | Note |
|---|---|---|---|---|
| `tarifs.consultation-specialiste-secteur1` | Consultation de médecin spécialiste en secteur 1, hors spécialités à tarif particulier (avec médecin traitant déclaré) | 26,50 € | [Service-Public.fr — Remboursement d’une consultation médicale (F1069, vérifié le 22/12/2024)](https://www.service-public.gouv.fr/particuliers/vosdroits/F1069) | Fiche vérifiée le 22/12/2024 : à confirmer sur ameli.fr (accès automatique bloqué). |
| `tarifs.consultation-complexe` | Consultation complexe (secteur 1) | 47,50 € | [Service-Public.fr — Remboursement d’une consultation médicale (F1069, vérifié le 22/12/2024)](https://www.service-public.gouv.fr/particuliers/vosdroits/F1069) | Fiche vérifiée le 22/12/2024 : à confirmer. |
| `tarifs.consultation-tres-complexe` | Consultation très complexe (secteur 1) | 60 € | [Service-Public.fr — Remboursement d’une consultation médicale (F1069, vérifié le 22/12/2024)](https://www.service-public.gouv.fr/particuliers/vosdroits/F1069) | Fiche vérifiée le 22/12/2024 : à confirmer. |
| `tarifs.base-remboursement-secteur2-non-optam` | Base de remboursement d’une consultation de généraliste ou spécialiste en secteur 2 non adhérent à l’OPTAM | 23 € | [Service-Public.fr — Remboursement d’une consultation médicale (F1069, vérifié le 22/12/2024)](https://www.service-public.gouv.fr/particuliers/vosdroits/F1069) | Fiche vérifiée le 22/12/2024 : à confirmer. |
| `remboursement.taux-amo-auxiliaires-medicaux` | Taux de prise en charge des actes d’auxiliaires médicaux (infirmier, kinésithérapeute…) | 60 % | [ameli.fr — Taux de remboursement](https://www.ameli.fr/assure/remboursements) | Non vérifié : ameli.fr bloque la lecture automatique. |
| `remboursement.taux-amo-alsace-moselle-consultation` | Taux de prise en charge d’une consultation pour un assuré du régime local d’Alsace-Moselle | 90 % | [ameli.fr — Taux de remboursement](https://www.ameli.fr/assure/remboursements) | Non vérifié sur une source officielle. |
| `conservation.dossier-medical-etablissement` | Durée de conservation du dossier médical en établissement de santé, à compter du dernier séjour ou de la dernière consultation externe | 20 ans | [Code de la santé publique, art. R1112-7 (conservation du dossier médical en établissement de santé)](https://www.legifrance.gouv.fr/codes/texte_lc/LEGITEXT000006072665) | Légifrance bloque la lecture automatique. Règles particulières (mineurs, décès) à préciser avec la formatrice. |

## Contenu pédagogique

Aucun élément marqué « à vérifier ».

## Autres points

- Structures, praticiens, adresses et numéros entièrement fictifs. Téléphones pris dans la plage de numéros réservée par l’ARCEP aux œuvres de fiction (04 65 71 xx xx, à vérifier) ; courriels en « .example » (domaine réservé). Les procédures et consignes de préparation sont des consignes internes inventées pour l’entraînement : en situation réelle, suivre celles de ta structure.
- Référentiel : CP5.SAV : doublon retiré dans le REAC (« Connaissance des lois relatives au secret professionnel et au secret médical »).
