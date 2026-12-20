#!/usr/bin/env bash
# Build the static site and publish dist/ to a remote directory.
# Required environment variables:
#   DEPLOY_HOST      remote host (IP or DNS name)
#   DEPLOY_USER      SSH user (default: root)
#   DEPLOY_PATH      target directory (default: /opt/test-work)
#   DEPLOY_SSH_KEY   private SSH key path (default: ~/.ssh/jolly_rhea_ed25519)
# Optional:
#   SSH_PORT         SSH port (default: 22)

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

: "${DEPLOY_HOST:?DEPLOY_HOST is required}"
DEPLOY_USER="${DEPLOY_USER:-root}"
DEPLOY_PATH="${DEPLOY_PATH:-/opt/test-work}"
DEPLOY_SSH_KEY="${DEPLOY_SSH_KEY:-$HOME/.ssh/jolly_rhea_ed25519}"
SSH_PORT="${SSH_PORT:-22}"

if [[ ! -f "$DEPLOY_SSH_KEY" ]]; then
  echo "SSH key not found: $DEPLOY_SSH_KEY" >&2
  exit 1
fi

if [[ "$DEPLOY_PATH" != /* ]]; then
  echo "DEPLOY_PATH must be an absolute path" >&2
  exit 1
fi

echo "==> Install dependencies"
pnpm install --frozen-lockfile

echo "==> Quality gates"
pnpm run typecheck
pnpm run lint
pnpm run format:check
pnpm run test

echo "==> Build"
pnpm run build

echo "==> Upload dist/ to ${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_PATH}"
ssh -i "$DEPLOY_SSH_KEY" -p "$SSH_PORT" -o BatchMode=yes \
  "${DEPLOY_USER}@${DEPLOY_HOST}" \
  "install -d -m 0755 '${DEPLOY_PATH}'"

rsync -az --delete --chmod=D755,F644 \
  -e "ssh -i '$DEPLOY_SSH_KEY' -p '$SSH_PORT' -o BatchMode=yes" \
  dist/ "${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_PATH}/"

echo "==> Done. Static files are in ${DEPLOY_PATH}."
