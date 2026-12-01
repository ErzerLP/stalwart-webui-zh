#!/usr/bin/env bash
set -euo pipefail
export PYTHONDONTWRITEBYTECODE=1
python3 -m unittest discover -s tests -p test_sync.py
python3 tests/community-build.py
node --test tests/*.test.mjs
node tests/community-layout.mjs
npm run typecheck
./node_modules/.bin/eslint src/
