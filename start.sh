#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

PORT="${PORT:-3000}"
DIST_DIR="$PROJECT_DIR/dist"

/usr/bin/time -p mkdir -p "$DIST_DIR"
/usr/bin/time -p npm install --no-audit --no-fund

# This is a static project. Copy the source assets into dist without retaining
# dependencies or repository metadata.
/usr/bin/time -p cp index.html style.css game.js "$DIST_DIR/"

if [[ -n "${OPENCODE_WEB_DIR:-}" ]]; then
  /usr/bin/time -p mkdir -p "$OPENCODE_WEB_DIR"
fi

# Required deployment metadata for the runtime controller.
RUNNER_TEMP="${RUNNER_TEMP:-/home/runner/work/_temp}"
/usr/bin/time -p mkdir -p "$RUNNER_TEMP/omgithub-web"
/usr/bin/time -p python3 - "$RUNNER_TEMP/omgithub-web/deployment-output.json" "$PROJECT_DIR" "$DIST_DIR" <<'PY'
import json
import sys

path, project, directory = sys.argv[1:]
with open(path, "w", encoding="utf-8") as file:
    json.dump({"project": project, "directory": directory}, file)
PY

export PORT
exec /usr/bin/time -p python3 -m http.server "$PORT" --directory "$DIST_DIR"
