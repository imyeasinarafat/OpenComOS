#!/usr/bin/env bash
# One-time setup: vendor the OpenBot engine as a git submodule.
# Run from the repository root:
#   ./scripts/setup-openbot.sh
set -euo pipefail

if [ -d vendor/openbot/.git ] || [ -f vendor/openbot/package.json ]; then
  echo "vendor/openbot already present."
  git submodule update --init --recursive vendor/openbot || true
  exit 0
fi

git submodule add https://github.com/openbot-hub/openbot.git vendor/openbot
git submodule update --init --recursive

# License compliance: the PolyForm Noncommercial LICENSE and NOTICE files
# ship inside the submodule and MUST stay untouched.
echo "OpenBot vendored at vendor/openbot (license files preserved inside)."
echo "Next: cp .env.example .env and configure OPENBOT_* variables."
