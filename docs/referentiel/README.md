# Référentiel officiel du titre SAMA

Tout le contenu de SAMA Trainer s’aligne sur ces documents. Ils ne sont **pas versionnés** : le REAC et le RE portent la mention « Reproduction interdite ». On les retélécharge avec :

```bash
npm run referentiel:fetch
```

Le script vérifie les empreintes SHA-256 (`SHA256SUMS`) et, si `poppler-utils` est installé, extrait le RE seul.

## Documents de référence

| Document | Version | Date | Fichier local |
| --- | --- | --- | --- |
| REAC — Référentiel emploi, activités, compétences, TP-00057 | v09 | validé le 10/06/2025 | `REAC_SAMA_TP-00057_v09_2025-06-10.pdf` |
| RE — Référentiel d’évaluation, TP-00057 | v09 | validé le 06/06/2025 | `RE_SAMA_TP-00057_v09_2025-06-06.pdf` (pages 37 à 66 du PDF combiné) |
| REAC + RE (copie complète) | v09 | — | `REAC+RE_SAMA_v09_copie-afbb.pdf` |
| Fiche RNCP 40800 (France Compétences) | — | — | `fiche_RNCP40800_francecompetences.html` |

- Arrêté du 02/06/2025, publié au JO du 06/06/2025, en vigueur au 01/09/2025.
- Niveau 4, code ROME M1609, NSF 324.

### Sources

- REAC : copie publiée par un organisme de formation, https://www.archi-med.fr/wp-content/uploads/2025/07/REAC_SAMA_V09_10062025-1.pdf
- REAC et RE : copie publiée par un organisme de formation, https://www.afbb-paris.com/formations/secretaire-medicale/referentiel.pdf
- Fiche RNCP : https://www.francecompetences.fr/recherche/rncp/40800/
- Titres professionnels du ministère du Travail : https://travail-emploi.gouv.fr/

Si ton centre de formation te transmet une autre version du REAC ou du RE, **c’est elle qui fait foi** : dépose-la ici et relance l’extraction.

## Conversion en `src/data/referentiel.json`

```bash
npm run referentiel:extract   # PDF → src/data/referentiel.json (nécessite pdftotext)
npm run validate:content      # vérifie le schéma
npm run rapports              # met à jour COUVERTURE_REAC.md et CONTENU_A_VERIFIER.md
```

Le script `scripts/extract-referentiel.ts` :

- lit le texte du REAC (`pdftotext -layout`), retire les en-têtes et pieds de page ;
- découpe chaque compétence en critères de performance (`CP1.CR1`…), savoir-faire techniques (`SFT`), organisationnels (`SFO`), relationnels (`SFR`) et savoirs (`SAV`) ;
- donne à chaque savoir-faire ou savoir une `cle` partagée entre compétences (ex. `appliquer-les-regles-d-identitovigilance`) ;
- ajoute la correspondance avec la grille du RE (tables `RE_CRITERES` et `RE_MODALITES` du script, saisies à la main).

**Relis toujours le résultat à la main** en le comparant au PDF : un changement de mise en page du document peut décaler les listes.

### Écarts entre le REAC et la grille du RE

Les corrections de l’app reprennent **les critères du REAC** (règle d’or). Chaque critère indique en plus s’il figure dans la grille de l’épreuve (`re.grille`), avec le libellé du RE quand il diffère :

- **CP1.CR1** : le RE ne cite que les procédures d’accueil et l’identitovigilance (le secret et la confidentialité restent exigés par le REAC).
- **CP3.CR1 et CP3.CR2** sont fusionnés dans le RE ; **CP3.CR3** y est reformulé.
- **CP3.CR4** (« Les opérations d’encaissement des actes médicaux sont réalisées ») est absent de la grille : il relève de l’entretien technique.
- **CP6.CR5** : le RE ne mentionne pas les délais.
- **CP6.CR6** (« Le professionnel de santé est alerté en cas d’erreur constatée ») est absent de la grille du RE mais exigé par le REAC.
- Les critères des compétences transversales (CT1 à CT3) sont évalués au travers des compétences professionnelles (RE § 3.3).
- **CP1** n’est évaluée qu’en mise en situation ; **CP2 à CP7** le sont aussi en entretien technique.
- Dans le REAC, les compétences transversales n’ont que des critères de performance (pas de liste de savoir-faire ni de savoirs).
