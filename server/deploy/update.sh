#!/usr/bin/env bash
# Pull the latest code, rebuild Aria's knowledge base, restart. Your .env, ai.env and data/ are kept.
set -euo pipefail
cd "$HOME/gaminghero"
git pull
node tools/build-kb.js
pm2 reload gaminghero
pm2 logs gaminghero --lines 5 --nostream
