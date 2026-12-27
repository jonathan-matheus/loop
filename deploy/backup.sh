#!/usr/bin/env bash
# Backup diário do Loop de produção (roda na VPS, na pasta do Loop).
# Guarda em LOOP_BACKUPS (no .env)/AAAA-MM-DD/:
#   loop-AAAA-MM-DD.sql.gz   pg_dump do banco
#   sha256                   para conferir uma cópia
# Apaga o que tiver mais de 7 dias.
# Agendado por loop-backup.timer. Rodar na mão: ./backup.sh
set -euo pipefail
cd "$(dirname "$0")"
RAIZ=$(sed -n 's/^LOOP_BACKUPS=//p' .env | tail -1)
[[ $RAIZ == /?* ]] || { echo "Defina LOOP_BACKUPS no .env, com o caminho completo. Backup não feito." >&2; exit 1; }
HOJE=$(date +%F)
DEST=$RAIZ/$HOJE
mkdir -p "$DEST"
chmod 700 "$RAIZ" "$DEST"

if ! docker compose ps --status running --services | grep -qx db; then
	echo "O banco do Loop não está rodando. Backup não feito." >&2
	exit 1
fi

# Grava em .tmp e só renomeia no fim: um backup pela metade nunca fica com
# o nome de um backup bom.
docker compose exec -T db sh -c 'pg_dump --no-owner -U "$POSTGRES_USER" "$POSTGRES_DB"' \
	| gzip -9 >"$DEST/loop-$HOJE.sql.gz.tmp"
gzip -t "$DEST/loop-$HOJE.sql.gz.tmp"
mv "$DEST/loop-$HOJE.sql.gz.tmp" "$DEST/loop-$HOJE.sql.gz"

chmod 600 "$DEST"/*.gz
(cd "$DEST" && sha256sum ./*.gz > sha256)

find "$RAIZ" -mindepth 1 -maxdepth 1 -type d -name '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]' -mtime +7 -exec rm -rf {} +
echo "backup ok: $DEST"; ls -lh "$DEST"
