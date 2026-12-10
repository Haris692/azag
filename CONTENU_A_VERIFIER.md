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

## glossaire — 16 à vérifier

- `gloss-amygdalectomie` (src/content/glossaire/actes-traitements.json) : Vérifier que la règle de l’autorisation d’opérer d’un mineur (signature des titulaires de l’autorité parentale) est formulée comme dans la procédure de l’établissement.
- `gloss-charte-marianne` (src/content/glossaire/droit-ethique.json) : Faire confirmer l’historique (charte Marianne vers 2005, référentiel Marianne, remplacement par Services Publics+ vers 2021) et la version à enseigner pour l’examen.
- `gloss-conservation-dossier-medical` (src/content/glossaire/droit-ethique.json) : Durée et règles particulières (mineurs, décès) à confirmer avec la formatrice : la valeur réglementaire citée est elle-même marquée « à vérifier ».
- `gloss-en-piece-identite` (src/content/glossaire/english.json) : Vérifier dans le référentiel national d’identitovigilance la liste des pièces d’identité à haut niveau de confiance (exclusion du permis de conduire).
- `gloss-frottis-cervico-uterin` (src/content/glossaire/examens.json) : Vérifier auprès de la HAS / de l’INCa les modalités actuelles du dépistage du cancer du col (répartition examen cytologique / test HPV selon l’âge).
- `gloss-chien-guide` (src/content/glossaire/handicap.json) : Faire confirmer les textes applicables à l’accès des chiens guides et d’assistance dans les établissements de santé, et les éventuelles restrictions dans les zones de soins (bloc, réanimation).
- `gloss-classification-internationale-des-maladies` (src/content/glossaire/hopital.json) : Vérifier la version de la CIM utilisée en France pour le PMSI à la date de la session (CIM-10 ou passage à la CIM-11).
- `gloss-traits-complementaires` (src/content/glossaire/identitovigilance.json) : Vérifier dans le RNIV la liste exacte des traits complémentaires et le classement des autres informations (adresse, téléphone).
- `gloss-attribut-d-identite` (src/content/glossaire/identitovigilance.json) : Vérifier la liste des attributs d’identité (homonyme, douteuse, fictive) et leurs cas d’usage dans la version en vigueur du RNIV.
- `gloss-piece-d-identite-a-haut-niveau-de-confiance` (src/content/glossaire/identitovigilance.json) : Vérifier dans le RNIV la liste exacte des dispositifs à haut niveau de confiance (titres de séjour, identité numérique) et les règles pour les mineurs ; confirmer le statut du permis de conduire.
- `gloss-permanence-des-soins-ambulatoires` (src/content/glossaire/organisation.json) : Vérifier le numéro d’accès à la permanence des soins dans la région de la structure (15 ou 116 117 selon les territoires).
- `gloss-regime-local-alsace-moselle` (src/content/glossaire/securite-sociale.json) : Faire confirmer les taux du régime local (valeur réglementaire elle-même à vérifier) et la prise en charge du forfait journalier par le régime local.
- `gloss-diagnostic` (src/content/glossaire/sigles.json) : Abréviation « Dc » pour « diagnostic » : usage variable selon les services (et risque de confusion avec DC = décès). Confirmer qu’elle est assez courante pour être enseignée.
- `gloss-demande-de-remboursement-electronique` (src/content/glossaire/teletransmission.json) : Préciser avec la formatrice ou la documentation SESAM-Vitale les cas d’usage exacts de la DRE (circuits vers les organismes complémentaires).
- `gloss-carte-de-personnel-d-etablissement` (src/content/glossaire/teletransmission.json) : Vérifier les usages autorisés de la CPE (préparation des FSE, appels aux téléservices INSi et ADRi) dans la documentation officielle.
- `gloss-mode-degrade` (src/content/glossaire/teletransmission.json) : Vérifier les conditions actuelles du mode dégradé, notamment l’obligation d’envoyer un justificatif papier à la caisse.

## questions — 15 à vérifier

- `q-cp1-028` (src/content/questions/cp1.json) : Vérifier la formulation actuelle des engagements : la charte Marianne (2005) a été remplacée par le référentiel Marianne, puis intégrée au programme Services Publics+. Confirmer la version attendue à l’examen.
- `q-cp3-008` (src/content/questions/cp3.json) : La base de remboursement d’une consultation en secteur 2 hors OPTAM est marquée « à vérifier » dans reglementaire.json : confirmer sur ameli.fr qu’elle s’applique à une consultation de dermatologue.
- `q-cp3-015` (src/content/questions/cp3.json) : Taux du régime local (valeur réglementaire marquée à vérifier) et maintien de la participation forfaitaire pour ses bénéficiaires : à confirmer sur ameli.fr.
- `q-cp3-028` (src/content/questions/cp3.json) : Confirmer sur ameli.fr l’obligation actuelle d’adresser une feuille de soins papier (duplicata) à la caisse pour une FSE en mode dégradé, compte tenu des évolutions liées à ADRi et à l’appli carte Vitale.
- `q-cp3-058` (src/content/questions/cp3.json) : La démarche Marianne a été prolongée par le programme Services Publics+ : vérifier avec la formatrice la formulation attendue à l’examen.
- `q-cp3-066` (src/content/questions/cp3.json) : La base de remboursement d’une consultation en secteur 2 hors OPTAM est marquée « à vérifier » dans reglementaire.json : confirmer sur ameli.fr qu’elle s’applique à une consultation de dermatologue.
- `q-cp4-015` (src/content/questions/cp4.json) : Faire confirmer que la mention de l’identité du patient (traits stricts) dans l’objet d’un message MSSanté est conforme aux consignes habituelles des structures ; la question rappelle que c’est exclu dans un courriel classique.
- `q-cp4-030` (src/content/questions/cp4.json) : Confirmer sur monespacesante.fr les possibilités actuelles de masquage des documents par le patient (et les exceptions éventuelles, comme l’auteur du document).
- `q-cp5-040` (src/content/questions/cp5.json) : Confirmer que les engagements de la charte (référentiel) Marianne sont bien prolongés par le programme « Services publics + », et la liste des engagements cités.
- `q-cp6-009` (src/content/questions/cp6.json) : Confirmer la règle de l’article R1112-1-2 du Code de la santé publique : lettre de liaison remise au patient le jour de sa sortie et adressée le même jour au médecin traitant et aux praticiens désignés.
- `q-cp6-051` (src/content/questions/cp6.json) : Confirmer la règle de l’article R1112-1-2 du Code de la santé publique : lettre de liaison remise au patient le jour de sa sortie.
- `q-cp7-008` (src/content/questions/cp7.json) : Confirmer les conditions d’accès du tuteur depuis la réforme des mesures de protection des majeurs (mesure avec représentation relative à la personne, art. L1111-7 CSP) et la conduite à tenir pour un curateur.
- `q-cp7-029` (src/content/questions/cp7.json) : La valeur conservation.dossier-medical-etablissement est elle-même à vérifier (R1112-7) ; faire préciser les règles particulières (patient mineur, décès) par la formatrice.
- `q-cp7-047` (src/content/questions/cp7.json) : Faire confirmer l’articulation des articles L1111-5 et L1111-7 du Code de la santé publique (opposition du mineur, accès des titulaires de l’autorité parentale) et la conduite à tenir quand la demande des parents porte sur des soins couverts par cette opposition.
- `q-cp7-049` (src/content/questions/cp7.json) : Faire confirmer si une demande présentée par un avocat muni d’un mandat exprès du patient est recevable, et quelles pièces exiger (mandat signé, pièce d’identité du patient).

## Autres points

- Structures, praticiens, adresses et numéros entièrement fictifs. Téléphones pris dans la plage de numéros réservée par l’ARCEP aux œuvres de fiction (04 65 71 xx xx, à vérifier) ; courriels en « .example » (domaine réservé). Les procédures et consignes de préparation sont des consignes internes inventées pour l’entraînement : en situation réelle, suivre celles de ta structure.
- Référentiel : CP5.SAV : doublon retiré dans le REAC (« Connaissance des lois relatives au secret professionnel et au secret médical »).
