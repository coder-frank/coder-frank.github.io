#!/usr/bin/env bash
# Rebuild assets/Ebuka_Mbanusi_Resume.pdf from resume/resume.html with headless Chrome.
# Needs Google Chrome and a network connection (for the web fonts).
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
  --virtual-time-budget=8000 \
  --print-to-pdf="assets/Ebuka_Mbanusi_Resume.pdf" \
  "file://$PWD/resume/resume.html" 2>/dev/null
echo "Wrote assets/Ebuka_Mbanusi_Resume.pdf"
