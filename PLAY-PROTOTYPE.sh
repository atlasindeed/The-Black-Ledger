#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
GODOT="${GODOT:-godot}"
python3 presentation/living/prepare.py
mkdir -p MY-LIFE
save="$(pwd)/MY-LIFE/Unified-Life.json"
if [[ ! -e "$save" ]]; then node reboot/prototype-launch.mjs "$save" 1851; fi
"$GODOT" --headless --editor --import --path presentation/living --quit
"$GODOT" --path presentation/living -- --ledger --life-save "$save"
