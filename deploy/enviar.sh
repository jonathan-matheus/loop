#!/usr/bin/env bash
# Monta a imagem loop:<versão do package.json> no PC e envia para a VPS.
# Uso (na raiz do projeto): deploy/enviar.sh
# Depois, na VPS: ajustar LOOP_VERSAO no /root/loop/.env e "docker compose up -d".
set -euo pipefail
cd "$(dirname "$0")/.."
VPS=${VPS:-bf_fedora_44}
VERSAO=$(sed -nE 's/^\s*"version": "([^"]+)".*/\1/p' package.json | head -1)

echo "→ montando loop:$VERSAO"
docker compose --profile prod build prod
docker tag loop-prod:latest "loop:$VERSAO"

echo "→ enviando para $VPS (docker save | gzip | ssh docker load)"
docker save "loop:$VERSAO" | gzip -1 | ssh "$VPS" 'gunzip | docker load'

echo "→ arquivos de configuração em /root/loop/"
ssh "$VPS" 'mkdir -p /root/loop/data && chmod 700 /root/loop'
scp -q deploy/compose.yml deploy/backup.sh deploy/.env.example "$VPS:/root/loop/"
scp -q deploy/loop-backup.service deploy/loop-backup.timer "$VPS:/etc/systemd/system/"
echo "ok: loop:$VERSAO está na VPS"
