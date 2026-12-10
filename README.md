# SAMA Trainer

Application d’entraînement au titre professionnel **Secrétaire assistant médico-administratif** (SAMA, REAC TP-00057 v09, RNCP 40800).

- Révisions (glossaire, flashcards, QCM), mises en situation métier et examens blancs.
- Correction toujours rendue **par critère de performance du REAC** (atteint, partiellement atteint, non atteint).
- 100 % dans le navigateur : **aucun compte, aucun serveur, aucun suivi**. La progression reste sur l’appareil (IndexedDB) et s’exporte en JSON.
- Application installable (PWA), utilisable **hors ligne**.
- Toutes les structures, personnes et données de patients sont **fictives**.

> Outil personnel non officiel. Vérifie les modalités exactes de ton examen avec ton centre de formation.

## Avancement

| Phase | Contenu                                                                     | État    |
| ----- | --------------------------------------------------------------------------- | ------- |
| 0     | Référentiel converti, schémas, design system, PWA, CI et déploiement        | ✅      |
| 1     | Glossaire, flashcards, QCM, tableau de bord, couverture du REAC             | ✅      |
| 2     | Agenda et prise de RDV (CP2), accueil en texte, oral et anglais (CP1)       | à venir |
| 3     | Admission et dossier, facturation et télétransmission (CP3), courrier (CP4) | à venir |
| 4     | Transcription (CP6), bureautique Word et Excel                              | à venir |
| 5     | Parcours patient (CP5), accès au dossier (CP7), journée au travail          | à venir |
| 6     | Examens blancs, préparation à l’oral, aide au dossier professionnel         | à venir |
| 7     | (option, désactivée par défaut) patient simulé par IA                       | à venir |

## Lancer en local

Prérequis : Node.js 20.19 ou plus récent.

```bash
npm ci
npm run dev        # http://localhost:5173/sama-trainer/
```

| Commande                                                      | Rôle                                                                                                                                 |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run build`                                               | valide le contenu, vérifie les types, construit `dist/`                                                                              |
| `npm run preview`                                             | sert le build sur http://localhost:4173/sama-trainer/                                                                                |
| `npm run lint` / `npm run typecheck` / `npm run format:check` | qualité (aucun avertissement toléré)                                                                                                 |
| `npm test`                                                    | tests unitaires (Vitest)                                                                                                             |
| `npm run test:e2e`                                            | tests de bout en bout (Playwright, sur le build : lancer `npm run build` avant ; `npx playwright install chromium` la première fois) |
| `npm run validate:content`                                    | valide tout le contenu JSON (schémas zod + références croisées)                                                                      |
| `npm run rapports`                                            | régénère `COUVERTURE_REAC.md` et `CONTENU_A_VERIFIER.md`                                                                             |
| `npm run referentiel:fetch`                                   | retélécharge le REAC, le RE et la fiche RNCP dans `docs/referentiel/`                                                                |
| `npm run referentiel:extract`                                 | reconvertit le REAC en `src/data/referentiel.json`                                                                                   |

## Déployer sur GitHub Pages

1. Le dépôt doit s’appeler `sama-trainer` (sinon, change `BASE` dans `vite.config.ts` : l’app est servie sous `/<nom-du-dépôt>/`).
2. Dans **Settings → Pages**, choisis **Source : GitHub Actions**.
3. Chaque merge sur `main` lance `.github/workflows/deploy.yml` : CI complète, build, puis publication sur `https://<utilisateur>.github.io/sama-trainer/`.

Les pull requests passent par `.github/workflows/ci.yml` : formatage, lint, types, tests unitaires, validation du contenu, rapports à jour, build, tests de bout en bout sur ordinateur et mobile (dont le fonctionnement hors ligne).

L’app utilise un `HashRouter` (adresses en `#/…`) : aucune configuration serveur n’est nécessaire.

## Ajouter du contenu

Tout le contenu est en JSON dans `src/content/`, validé au build. Le format de chaque collection, avec des exemples, est décrit dans [`src/content/README.md`](src/content/README.md).

En bref :

1. Ajoute tes éléments dans un fichier JSON du bon dossier (un fichier = un tableau).
2. Relie chaque élément au REAC (`competences`, `couvre`, `criteres`).
3. N’écris **aucun chiffre réglementaire** : cite `{{reg:<id>}}`.
4. `npm run validate:content && npm run rapports`.

## Mettre à jour les valeurs réglementaires

Fichier : `src/data/reglementaire.json`. Chaque valeur a la forme :

```json
{
  "id": "reste-a-charge.participation-forfaitaire.montant",
  "categorie": "reste-a-charge",
  "libelle": "Participation forfaitaire par consultation, acte médical, acte de radiologie ou de biologie",
  "valeur": 2,
  "unite": "EUR",
  "source": {
    "libelle": "Service-Public.fr — Ticket modérateur, forfait et franchises (F165)",
    "url": "https://www.service-public.gouv.fr/particuliers/vosdroits/F165"
  },
  "verifieLe": "2026-12-09",
  "aVerifier": false,
  "note": "Non applicable : mineurs, femmes enceintes (…), bénéficiaires de la C2S et de l’AME."
}
```

Champs facultatifs : `applicableDepuis` (date d’entrée en vigueur), `note`, `historique` (anciennes valeurs, chacune avec `valeur` et `jusquAu`).

Pour changer une valeur :

1. Vérifie-la sur une **source officielle** (ameli.fr, service-public.gouv.fr, Légifrance).
2. Mets à jour `valeur`, `applicableDepuis`, `source`, `verifieLe` ; garde l’ancienne valeur dans `historique`.
3. Passe `aVerifier` à `false` seulement si la source officielle la confirme.
4. `npm run validate:content && npm run rapports` : tous les exercices qui citent cet identifiant utilisent automatiquement la nouvelle valeur.

Les valeurs `"aVerifier": true` portent un badge « à vérifier » dans l’app et sont listées dans [`CONTENU_A_VERIFIER.md`](CONTENU_A_VERIFIER.md).

## Mettre à jour le référentiel

Voir [`docs/referentiel/README.md`](docs/referentiel/README.md) : téléchargement, extraction (`npm run referentiel:extract`), relecture manuelle et correspondance avec la grille du RE. Si ton centre de formation te transmet une autre version du REAC ou du RE, c’est elle qui fait foi.

Les durées et le déroulé des épreuves sont dans `src/data/examen.json` (jamais écrits en dur dans le code).

## Architecture

```
docs/referentiel/   REAC, RE, fiche RNCP (non versionnés), script de téléchargement
scripts/            extraction du référentiel, validation du contenu, rapports
src/
  app/              routes, mise en page, navigation, thème, service worker
  modules/          une page ou un simulateur par dossier
  engine/           logique pure et testée : couverture, valeurs réglementaires, formules, correction des questions,
                    révision espacée (SM-2), maîtrise des critères, prise en charge financière, liens vers le glossaire
  content/          contenu pédagogique JSON + chargement dans le navigateur
  data/             referentiel.json, reglementaire.json, examen.json, structures.json
  schemas/          schémas zod (source unique des types TypeScript)
  db/               base locale Dexie, export et import de la progression
  ui/               composants partagés (design system clair / sombre, accessibles)
tests/unit          Vitest
tests/e2e           Playwright
```

Bibliothèques : React 19, Vite, TypeScript strict, Tailwind CSS 4, react-router, Zustand, Dexie, zod, vite-plugin-pwa, lucide-react, Fuse.js. Toutes open source et gratuites.

### Comment la progression est calculée

- **Révision espacée** (`src/engine/srs`) : algorithme SM-2. Une carte réussie revient après 1 jour, puis 6 jours, puis un intervalle multiplié par sa facilité ; une carte ratée repart de zéro. Les erreurs des QCM et des mini-jeux créent automatiquement une carte.
- **Maîtrise d’un critère** (`src/engine/maitrise`) : moyenne de ses résultats, pondérée par l’ancienneté (un résultat perd la moitié de son poids tous les 21 jours). Statut atteint, partiel ou non atteint selon les seuils de `examen.json`.
- **Maîtrise d’une compétence** : moyenne de ses critères, un critère jamais travaillé comptant pour 0.
- **Calculs** (`src/engine/formule`, `src/engine/finance`) : formules sans `eval`, alimentées par `reglementaire.json` et les données du cas.

## Confidentialité

Aucune donnée ne quitte l’appareil : pas de compte, pas d’analytics, pas d’appel réseau en dehors du chargement de l’app. Pense à exporter ta progression (Paramètres → Exporter) : si les données du site sont effacées, elle disparaît.
