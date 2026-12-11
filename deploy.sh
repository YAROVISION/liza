#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

SSH_HOST="psystudent-vps"
REMOTE_DIR="/var/www/psystudent.online"

if [[ -f "${SCRIPT_DIR}/.env" ]]; then
  while IFS='=' read -r key val; do
    case "$key" in
      HOSTINGER_VPS_SSH_HOST) [[ -n "$val" ]] && SSH_HOST="$val" ;;
      HOSTINGER_REMOTE_DIR) [[ -n "$val" ]] && REMOTE_DIR="$val" ;;
    esac
  done < "${SCRIPT_DIR}/.env"
fi

echo "Deploying public site files to ${SSH_HOST}:${REMOTE_DIR}/ ..."

rsync -avz --delete \
  --exclude='*.docx' \
  --exclude='.DS_Store' \
  --exclude='Thumbs.db' \
  --exclude='desktop.ini' \
  --include='/*.html' \
  --include='/css/***' \
  --include='/js/***' \
  --include='/assets/***' \
  --exclude='*' \
  "$@" \
  "${SCRIPT_DIR}/" "${SSH_HOST}:${REMOTE_DIR}/"

echo "Deploy complete."
