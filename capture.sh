#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"

: "${CAPTURE_URL:?Set CAPTURE_URL to the public preview URL.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the capture evidence directory.}"
: "${RUNTIME_DIR:?RUNTIME_DIR is required by the runtime capture runner.}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
