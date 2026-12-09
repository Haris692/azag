#!/usr/bin/env bash
# Retélécharge les documents officiels du titre SAMA dans docs/referentiel/.
# Les PDF ne sont pas versionnés (mention « Reproduction interdite » du REAC et du RE).
# Usage : npm run referentiel:fetch
set -euo pipefail
cd "$(dirname "$0")"

REAC_URL="https://www.archi-med.fr/wp-content/uploads/2025/07/REAC_SAMA_V09_10062025-1.pdf"
REAC_RE_URL="https://www.afbb-paris.com/formations/secretaire-medicale/referentiel.pdf"
RNCP_URL="https://www.francecompetences.fr/recherche/rncp/40800/"

echo "→ REAC TP-00057 v09"
curl -fsSL -o REAC_SAMA_TP-00057_v09_2025-06-10.pdf "$REAC_URL"
echo "→ REAC + RE (copie AFBB : pages 1-36 = REAC, pages 37-66 = RE)"
curl -fsSL -o REAC+RE_SAMA_v09_copie-afbb.pdf "$REAC_RE_URL"
echo "→ Fiche RNCP 40800"
curl -fsSL -o fiche_RNCP40800_francecompetences.html "$RNCP_URL"

echo "→ Vérification des empreintes"
sha256sum -c SHA256SUMS || {
  echo "⚠ Les empreintes ont changé : le document en ligne a peut-être été mis à jour."
  echo "  Relis-le, puis relance « npm run referentiel:extract » et mets à jour SHA256SUMS."
}

if command -v pdfseparate >/dev/null && command -v pdfunite >/dev/null; then
  echo "→ Extraction du RE seul (pages 37 à 66)"
  tmp="$(mktemp -d)"
  pdfseparate -f 37 -l 66 REAC+RE_SAMA_v09_copie-afbb.pdf "$tmp/p-%02d.pdf"
  pdfunite "$tmp"/p-*.pdf RE_SAMA_TP-00057_v09_2025-06-06.pdf
  rm -rf "$tmp"
else
  echo "(poppler-utils absent : le RE reste dans le PDF combiné, pages 37 à 66)"
fi
echo "OK"
