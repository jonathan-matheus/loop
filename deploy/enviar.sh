#!/usr/bin/env bash
# Monta a imagem loop:<versão do package.json> no PC e envia para a VPS.
# Uso (na raiz do projeto): deploy/enviar.sh
# Lê do .env do PC: LOOP_VPS, LOOP_VPS_PASTA, LOOP_BACKUP_HORARIO e LOOP_DOMINIO (opcional).
# Depois, na VPS: ajustar LOOP_VERSAO no .env e "docker compose up -d".
set -euo pipefail
cd "$(dirname "$0")/.."
do_env() { sed -n "s/^$1=//p" .env | tail -1; }
VPS=${VPS:-$(do_env LOOP_VPS)}
PASTA=$(do_env LOOP_VPS_PASTA)
HORARIO=$(do_env LOOP_BACKUP_HORARIO)
HORARIO=${HORARIO:-*-*-* 03:00:00}
DOMINIO=$(do_env LOOP_DOMINIO)
VERSAO=$(sed -nE 's/^\s*"version": "([^"]+)".*/\1/p' package.json | head -1)
[[ -n $VPS ]] || { echo "Defina LOOP_VPS no .env (apelido do SSH)." >&2; exit 1; }
[[ $PASTA =~ ^/[A-Za-z0-9._/-]+$ ]] || { echo "Defina LOOP_VPS_PASTA no .env (caminho completo, sem espaços)." >&2; exit 1; }
[[ -z $DOMINIO || $DOMINIO =~ ^[a-z0-9-]+(\.[a-z0-9-]+)+$ ]] || { echo "LOOP_DOMINIO inválido no .env (só o domínio, sem https://)." >&2; exit 1; }

# Instalação antiga sem as variáveis novas: para antes de mudar qualquer coisa.
ssh "$VPS" "[ ! -f $PASTA/.env ] || { grep -q '^LOOP_PORTA=.' $PASTA/.env && grep -q '^LOOP_BACKUPS=/' $PASTA/.env; }" || {
	echo "Não consegui confirmar LOOP_PORTA e LOOP_BACKUPS no .env da VPS (ver deploy/.env.example). Nada foi enviado." >&2
	exit 1
}

echo "→ montando loop:$VERSAO"
docker compose --profile prod build prod
docker tag loop-prod:latest "loop:$VERSAO"

echo "→ enviando para a VPS (docker save | gzip | ssh docker load)"
docker save "loop:$VERSAO" | gzip -1 | ssh "$VPS" 'gunzip | docker load'

echo "→ arquivos de configuração"
ssh "$VPS" "mkdir -p $PASTA/data && chmod 700 $PASTA"
scp -q deploy/compose.yml deploy/backup.sh deploy/.env.example "$VPS:$PASTA/"
sed "s|@PASTA@|$PASTA|" deploy/loop-backup.service | ssh "$VPS" 'cat > /etc/systemd/system/loop-backup.service'
sed "s|@HORARIO@|$HORARIO|" deploy/loop-backup.timer | ssh "$VPS" 'cat > /etc/systemd/system/loop-backup.timer'
if [[ -n $DOMINIO ]]; then
	# Só deixa o arquivo na pasta do Loop: copiar para o Caddy é um passo à mão.
	sed "s|^@DOMINIO@|$DOMINIO|" deploy/loop.caddy | ssh "$VPS" "cat > $PASTA/loop.caddy"
fi
echo "ok: loop:$VERSAO está na VPS"
