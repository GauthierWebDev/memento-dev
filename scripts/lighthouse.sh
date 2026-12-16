#!/usr/bin/env bash
# Lighthouse CI sur dist/, avec le Chromium installé par Playwright si aucun Chrome n'est indiqué.
set -euo pipefail
CHROME_PATH="${CHROME_PATH:-$(node -e 'import("@playwright/test").then((module) => console.log(module.chromium.executablePath()))')}"
export CHROME_PATH
pnpm exec lhci autorun
