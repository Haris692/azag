# Contenu pédagogique

Chaque dossier est une **collection**. Chaque fichier `.json` d’un dossier contient un **tableau** d’éléments. On peut découper une collection en autant de fichiers que l’on veut (par catégorie, par compétence, par lot) : l’app les charge tous.

| Dossier | Collection | Schéma |
| --- | --- | --- |
| `glossaire/` | Termes du glossaire | `src/schemas/glossaire.ts` |
| `questions/` | QCM et quiz | `src/schemas/questions.ts` |
| `scenarios/accueil/` | Scénarios d’accueil à embranchements | `src/schemas/scenarios.ts` |
| `scenarios/agenda/` | Scénarios d’agenda | `src/schemas/scenarios.ts` |
| `patients/` | Patients fictifs | `src/schemas/patients.ts` |

Après chaque ajout :

```bash
npm run validate:content   # schémas zod + références croisées (bloque le build en cas d’erreur)
npm run rapports           # met à jour COUVERTURE_REAC.md et CONTENU_A_VERIFIER.md
```

## Champs communs à tout élément

```jsonc
{
  "id": "gloss-gastroscopie",       // unique dans toute l’app : minuscules, chiffres, tirets
  "competences": ["CP6", "CP2"],    // au moins une compétence du REAC
  "couvre": [                       // ce que l’élément travaille dans le référentiel
    "CP6.SAV3",                     //   un identifiant exact (voir la page Référentiel de l’app)
    "cle:connaissance-de-la-terminologie-medicale" // ou une notion partagée, appliquée à chaque compétence listée
  ],
  "niveau": 1,                      // 1 = découverte, 2 = maîtrise, 3 = examen
  "tags": ["endoscopie"],
  "source": { "libelle": "HAS — …", "url": "https://…" }, // facultatif
  "aVerifier": false,               // true = badge « à vérifier » + ligne dans CONTENU_A_VERIFIER.md
  "noteVerification": "…"           // facultatif : ce qu’il faut faire confirmer
}
```

- Les identifiants du référentiel ont la forme `CP1.CR2` (critère de performance), `CP1.SFT3` / `SFO` / `SFR` (savoir-faire techniques, organisationnels, relationnels) et `CP1.SAV12` (savoirs).
- Une entrée `cle:…` couvre la même notion dans **chacune des compétences de l’élément** qui la contient. La validation échoue si la clé n’existe dans aucune d’elles.

## Règles de contenu

1. **Données fictives uniquement.** Aucun vrai patient, aucune vraie marque. Logiciels : AgendaSanté, DPI Horizon, FactuVital, MessSanté Pro.
2. **Aucun chiffre réglementaire écrit en dur.** On cite la valeur de `src/data/reglementaire.json` :
   - dans un texte : `{{reg:reste-a-charge.participation-forfaitaire.montant}}` ;
   - dans une formule de calcul : `reg:remboursement.taux-amo-consultation`.
   La validation échoue si l’identifiant n’existe pas.
3. **En cas de doute**, `"aVerifier": true` avec une `noteVerification`.
4. **Pas de diagnostic, pas de posologie, pas de conseil médical.**

## Exemples

### Terme du glossaire (`glossaire/*.json`)

```json
{
  "id": "gloss-gastroscopie",
  "competences": ["CP6"],
  "couvre": [],
  "niveau": 1,
  "terme": "Gastroscopie",
  "categorie": "examens",
  "definitionSimple": "Examen qui permet de regarder l’intérieur de l’estomac avec une petite caméra.",
  "definitionExamen": "Endoscopie digestive haute explorant l’œsophage, l’estomac et le duodénum.",
  "decomposition": [
    { "morceau": "gastr", "sens": "estomac", "nature": "racine" },
    { "morceau": "o", "sens": "voyelle de liaison", "nature": "voyelle-de-liaison" },
    { "morceau": "scopie", "sens": "examen visuel", "nature": "suffixe" }
  ],
  "exemple": "Un patient appelle pour sa gastroscopie : tu lui rappelles les consignes de préparation remises par le service.",
  "anglais": { "terme": "gastroscopy" },
  "synonymes": ["fibroscopie gastrique"],
  "pieges": ["-scopie (regarder) ≠ -tomie (couper) ≠ -ectomie (enlever)"],
  "lies": ["gloss-endoscopie"]
}
```

Catégories : voir `CATEGORIES_GLOSSAIRE` dans `src/schemas/glossaire.ts`. Les identifiants de `lies` doivent exister.

### Question (`questions/*.json`)

Types : `choix-unique`, `choix-multiple`, `vrai-faux`, `appariement`, `texte-a-trous`, `ordre`, `calcul`, `canal`, `mini-cas`. Chaque question a un `enonce`, une `explication` détaillée, des termes du `glossaire` liés et les `criteres` de performance évalués.

```json
{
  "id": "q-cp3-calcul-001",
  "competences": ["CP3"],
  "couvre": ["CP3.SAV5"],
  "niveau": 2,
  "type": "calcul",
  "enonce": "Consultation chez le médecin traitant en secteur 1 : quelle est la part remboursée par l’Assurance maladie ?",
  "variables": {},
  "formule": "reg:tarifs.consultation-generaliste-secteur1 * reg:remboursement.taux-amo-consultation / 100 - reg:reste-a-charge.participation-forfaitaire.montant",
  "unite": "EUR",
  "etapes": [
    "Base de remboursement : {{reg:tarifs.consultation-generaliste-secteur1}}",
    "Taux AMO : {{reg:remboursement.taux-amo-consultation}}",
    "On retire la participation forfaitaire : {{reg:reste-a-charge.participation-forfaitaire.montant}}"
  ],
  "explication": "La part AMO est calculée sur la base de remboursement, puis la participation forfaitaire est déduite.",
  "glossaire": [],
  "criteres": ["CP3.CR3"]
}
```


Texte à trous : chaque trou est noté `[[id]]` dans `texte`. Sans `choix`, la saisie est libre (casse, espaces et apostrophes ignorés, accents exigés) ; avec `choix`, une liste déroulante. Canal : choisir parmi les clés de `CANAUX` (`src/schemas/questions.ts`).

#### Données du cas et formules

- Les données propres au cas (tarif pratiqué, nombre de jours, montant donné par le patient…) sont déclarées dans `variables` (`{"tarif": 50, "jours": 3}`), citées dans les textes par `{{var:tarif}}` et dans les formules par leur nom (`tarif`). Une sous-question de mini-cas hérite des variables du cas.
- Les valeurs réglementaires restent dans `reglementaire.json` : `{{reg:…}}` dans les textes, `reg:…` dans les formules.
- Grammaire des formules : `+ - * /`, parenthèses, nombres (point décimal), `min(a, b, …)`, `max(a, b, …)`, `arrondi(x)` (2 décimales) ou `arrondi(x, n)`. Mettre des espaces autour du signe moins : `reg:a - 2`.
- Unités : `EUR`, `pourcentage`, `jours`, `nombre`. La saisie de l’apprenant accepte la virgule, les espaces et le symbole (`12,50 €`). `tolerance` vaut 0,01 par défaut.
- La validation refuse un montant ou un pourcentage écrit en dur dans un texte (`2 €`, `70 %`) : il faut passer par `{{reg:…}}` ou `{{var:…}}`.

#### Correction

- Choix multiple et canal : (bonnes cases cochées − mauvaises cases cochées) / nombre de bonnes réponses, jamais négatif.
- Appariement, texte à trous, ordre : part des éléments justes. Mini-cas : moyenne des sous-questions.
- Une réponse incomplète rapporte des points partiels mais reste une erreur (elle revient dans « Mes erreurs »).
- Les critères listés dans `criteres` (et ceux des sous-questions d’un mini-cas) reçoivent le score de la question : c’est ce qui alimente la maîtrise par critère du tableau de bord.

### Scénario d’accueil (`scenarios/accueil/*.json`)

Un graphe de nœuds. Chaque choix mène à un nœud `suivant` et peut avoir des `effets` sur les critères du REAC (`delta` de -2 à +2, avec un commentaire affiché dans la correction). Il faut au moins un nœud `"fin": true`.

```json
{
  "id": "acc-tel-resultats-001",
  "competences": ["CP1", "CT1"],
  "couvre": ["CP1.SFT1"],
  "niveau": 2,
  "titre": "Un patient demande ses résultats par téléphone",
  "canal": "telephone",
  "structureId": "msp-tilleuls",
  "contexte": "Il est 10 h, la salle d’attente est pleine.",
  "dureeMaxSec": 300,
  "debut": "n1",
  "noeuds": {
    "n1": {
      "locuteur": "patient",
      "texte": "Bonjour, je voudrais mes résultats de prise de sang.",
      "choix": [
        {
          "texte": "Je vérifie d’abord votre identité : pouvez-vous me donner votre nom de naissance, prénom et date de naissance ?",
          "suivant": "n2",
          "effets": [{ "critere": "CP1.CR1", "delta": 1, "commentaire": "Identitovigilance appliquée avant toute information." }]
        }
      ]
    },
    "n2": { "locuteur": "narrateur", "texte": "Fin du scénario.", "fin": true }
  }
}
```

### Scénario d’agenda (`scenarios/agenda/*.json`)

Planning initial, demandes reçues (face à face, téléphone, mail, répondeur) et objectifs vérifiables, chacun relié à un critère (`rdv-cree`, `aucun-chevauchement`, `disponibilites-respectees`, `ordre-actes`, `rdv-deplace-ou-annule`, `tracabilite`, `professionnel-informe`, `consignes-transmises`). Les praticiens, types de rendez-vous et salles viennent de `src/data/structures.json`.

## Données de référence (`src/data/`)

| Fichier | Rôle |
| --- | --- |
| `referentiel.json` | REAC v09 converti (voir `docs/referentiel/README.md`) |
| `reglementaire.json` | Montants, taux, délais, avec `source`, `verifieLe` et `aVerifier` |
| `examen.json` | Formats et durées des épreuves (session du titre, CCP1, CCP2, entretien final), seuils atteint / partiel |
| `structures.json` | Les 3 structures fictives : praticiens, horaires, types de rendez-vous, salles, procédures |
