#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

IMAGE_NAME="${IMAGE_NAME:-satz-satz}"
CONTAINER_NAME="${CONTAINER_NAME:-satz-satz}"
PORT="${PORT:-8099}"

docker build -t "$IMAGE_NAME" -f "$ROOT_DIR/Dockerfile" "$ROOT_DIR"
docker rm -f "$CONTAINER_NAME" >/dev/null 2>&1 || true

echo "Starting $CONTAINER_NAME on http://localhost:$PORT"
exec docker run --rm --name "$CONTAINER_NAME" -p "$PORT:80" "$IMAGE_NAME"
