#!/usr/bin/env bash
# Build and publish the static frontend and FastAPI backend to separate remote paths.
# Required environment variables:
#   DEPLOY_HOST          remote host (IP or DNS name)
# Optional:
#   DEPLOY_USER          SSH user (default: root)
#   DEPLOY_PATH          static frontend directory (default: /opt/test-work)
#   DEPLOY_BACKEND_PATH  backend code directory (default: /opt/test-work-backend)
#   DEPLOY_DATA_PATH     writable SQLite directory (default: /opt/test-work-data)
#   DEPLOY_VENV_PATH     backend virtualenv (default: /opt/test-work-venv)
#   DEPLOY_SSH_KEY       private SSH key path (default: ~/.ssh/jolly_rhea_ed25519)
#   SSH_PORT             SSH port (default: 22)
#   SSH_TRIES            SSH/upload attempts on transient network errors (default: 5)
#   BACKEND_PYTHON       local Python with backend dev dependencies for pre-deploy tests
#   DEPLOY_SYSTEMD       sync/restart systemd unit when paths are default (default: 1)
#   SERVICE_NAME         systemd unit name (default: test-work-api.service)

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

: "${DEPLOY_HOST:?DEPLOY_HOST is required}"
DEPLOY_USER="${DEPLOY_USER:-root}"
DEPLOY_PATH="${DEPLOY_PATH:-/opt/test-work}"
DEPLOY_BACKEND_PATH="${DEPLOY_BACKEND_PATH:-/opt/test-work-backend}"
DEPLOY_DATA_PATH="${DEPLOY_DATA_PATH:-/opt/test-work-data}"
DEPLOY_VENV_PATH="${DEPLOY_VENV_PATH:-/opt/test-work-venv}"
DEPLOY_SSH_KEY="${DEPLOY_SSH_KEY:-$HOME/.ssh/jolly_rhea_ed25519}"
SSH_PORT="${SSH_PORT:-22}"
SSH_TRIES="${SSH_TRIES:-5}"
DEPLOY_SYSTEMD="${DEPLOY_SYSTEMD:-1}"
SERVICE_NAME="${SERVICE_NAME:-test-work-api.service}"
SSH_OPTS=(-i "$DEPLOY_SSH_KEY" -p "$SSH_PORT" -o BatchMode=yes -o ConnectTimeout=15)
REMOTE="${DEPLOY_USER}@${DEPLOY_HOST}"

if [[ ! -f "$DEPLOY_SSH_KEY" ]]; then
  echo "SSH key not found: $DEPLOY_SSH_KEY" >&2
  exit 1
fi

for path in "$DEPLOY_PATH" "$DEPLOY_BACKEND_PATH" "$DEPLOY_DATA_PATH" "$DEPLOY_VENV_PATH"; do
  if [[ "$path" != /* ]]; then
    echo "Deploy paths must be absolute: $path" >&2
    exit 1
  fi
  case "$path" in
    *" "* | *"'"* | *'"'*)
      echo "Deploy paths must not contain spaces or quotes: $path" >&2
      exit 1
      ;;
  esac
done

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

ssh_cmd() {
  local attempt
  for attempt in $(seq 1 "$SSH_TRIES"); do
    if ssh "${SSH_OPTS[@]}" "$REMOTE" "$@"; then
      return 0
    fi
    echo "SSH command failed (attempt ${attempt}/${SSH_TRIES}), retrying..." >&2
    sleep 2
  done
  return 1
}

upload_file() {
  local src="$1" dst="$2" size sum attempt
  size="$(wc -c < "$src" | tr -d ' ')"
  sum="$(sha256sum "$src" | awk '{print $1}')"
  for attempt in $(seq 1 "$SSH_TRIES"); do
    if ssh "${SSH_OPTS[@]}" "$REMOTE" "cat > '${dst}'" < "$src"; then
      if ssh "${SSH_OPTS[@]}" "$REMOTE" \
        "printf '%s  %s\\n' '${sum}' '${dst}' | sha256sum -c - >/dev/null"; then
        return 0
      fi
      echo "Checksum mismatch for ${dst} (attempt ${attempt}/${SSH_TRIES}), retrying..." >&2
    else
      echo "Upload failed for ${dst} (attempt ${attempt}/${SSH_TRIES}), retrying..." >&2
    fi
    sleep 2
  done
  echo "Failed to upload ${src} to ${dst} (${size} bytes)" >&2
  return 1
}

echo "==> Install frontend dependencies"
pnpm install --frozen-lockfile

echo "==> Frontend quality gates"
pnpm run typecheck
pnpm run lint
pnpm run format:check
pnpm run test

if [[ -n "${BACKEND_PYTHON:-}" ]]; then
  echo "==> Backend quality gates"
  (
    cd backend
    "$BACKEND_PYTHON" -m pytest -q
    "$BACKEND_PYTHON" -m ruff check .
    "$BACKEND_PYTHON" -m ruff format --check .
  )
else
  echo "==> Backend tests skipped (set BACKEND_PYTHON to run them before deploy)"
fi

echo "==> Build frontend"
pnpm run build

echo "==> Package artifacts"
tar -C dist -czf "$TMP_DIR/frontend.tgz" .
tar -C backend \
  --exclude='__pycache__' \
  --exclude='.pytest_cache' \
  --exclude='.ruff_cache' \
  --exclude='tests' \
  -czf "$TMP_DIR/backend.tgz" app data requirements.txt

echo "==> Upload artifacts"
upload_file "$TMP_DIR/frontend.tgz" /tmp/test-work-frontend.tgz
upload_file "$TMP_DIR/backend.tgz" /tmp/test-work-backend.tgz
upload_file "$ROOT_DIR/deploy/test-work-api.service" /tmp/test-work-api.service

echo "==> Publish static frontend to ${DEPLOY_PATH}"
ssh_cmd "set -eu
  test -s /tmp/test-work-frontend.tgz
  tar -tzf /tmp/test-work-frontend.tgz >/dev/null
  install -d -m 0755 '${DEPLOY_PATH}'
  find '${DEPLOY_PATH}' -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +
  tar -xzf /tmp/test-work-frontend.tgz --no-same-owner --no-same-permissions -C '${DEPLOY_PATH}'
  chmod -R u=rwX,go=rX '${DEPLOY_PATH}'
  if [ \"\$(id -u)\" = 0 ]; then chown -R root:root '${DEPLOY_PATH}'; fi
  rm -f /tmp/test-work-frontend.tgz"

echo "==> Publish backend to ${DEPLOY_BACKEND_PATH} and install Python dependencies"
ssh_cmd "set -eu
  test -s /tmp/test-work-backend.tgz
  tar -tzf /tmp/test-work-backend.tgz >/dev/null
  install -d -m 0755 '${DEPLOY_BACKEND_PATH}' '${DEPLOY_DATA_PATH}'
  find '${DEPLOY_BACKEND_PATH}' -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +
  tar -xzf /tmp/test-work-backend.tgz --no-same-owner --no-same-permissions -C '${DEPLOY_BACKEND_PATH}'
  chmod -R u=rwX,go=rX '${DEPLOY_BACKEND_PATH}'
  if [ \"\$(id -u)\" = 0 ]; then chown -R root:root '${DEPLOY_BACKEND_PATH}'; fi
  if [ ! -x '${DEPLOY_VENV_PATH}/bin/python' ]; then
    python3 -m venv '${DEPLOY_VENV_PATH}'
  fi
  '${DEPLOY_VENV_PATH}/bin/python' -m pip install --disable-pip-version-check --quiet -r '${DEPLOY_BACKEND_PATH}/requirements.txt'
  rm -f /tmp/test-work-backend.tgz"

if [[ "$DEPLOY_SYSTEMD" = "1" ]]; then
  if [[ "$DEPLOY_USER" != "root" || "$DEPLOY_PATH" != "/opt/test-work" ||
    "$DEPLOY_BACKEND_PATH" != "/opt/test-work-backend" ||
    "$DEPLOY_DATA_PATH" != "/opt/test-work-data" ||
    "$DEPLOY_VENV_PATH" != "/opt/test-work-venv" ]]; then
    echo "==> Skipping systemd unit sync: it is configured for default paths and root."
  else
    echo "==> Sync systemd unit and restart ${SERVICE_NAME}"
    ssh_cmd "set -eu
      test -s /tmp/test-work-api.service
      install -m 0644 /tmp/test-work-api.service '/etc/systemd/system/${SERVICE_NAME}'
      rm -f /tmp/test-work-api.service
      systemctl daemon-reload
      systemctl enable '${SERVICE_NAME}' >/dev/null 2>&1 || true
      systemctl restart '${SERVICE_NAME}'
      for _ in 1 2 3 4 5 6 7 8 9 10; do
        curl -fsS --max-time 2 http://127.0.0.1:8011/api/health >/dev/null 2>&1 && break
        sleep 1
      done
      curl -fsS --max-time 5 http://127.0.0.1:8011/api/health >/dev/null
      systemctl is-active '${SERVICE_NAME}'"
  fi
fi

echo "==> Done. Frontend: ${DEPLOY_PATH}; backend: ${DEPLOY_BACKEND_PATH}."
