#!/bin/sh
# Pull images for the requested version and restart the stack.
# Usage:
#   ./update.sh            # use IMAGE_TAG from .env
#   ./update.sh v1.1.0     # pull and run a specific tag
set -e

cd "$(dirname "$0")"

if [ -n "$1" ]; then
  export IMAGE_TAG="$1"
fi

echo "Deploying version: ${IMAGE_TAG:-$(grep -E '^IMAGE_TAG=' .env 2>/dev/null | cut -d= -f2)}"

docker compose pull
docker compose up -d --remove-orphans
docker compose ps
