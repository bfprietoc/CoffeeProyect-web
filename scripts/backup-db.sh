#!/usr/bin/env bash
# backup-db.sh — backup diario de la DB de producción (Fase 2 del PRODUCTION_PLAN).
#
# Diseñado para correr como systemd user timer en wake-agent (04:00), pero se
# puede ejecutar a mano desde el repo:
#   ./scripts/backup-db.sh
#
# Qué hace:
#   1. pg_dump del contenedor postgres del stack → backups/coffeedb-<stamp>.sql.gz
#   2. Retención: borra dumps locales con más de BACKUP_KEEP_DAYS días (default 7)
#   3. Copia off-machine OPCIONAL: si BACKUP_REMOTE está definido (p. ej.
#      "r2:coffe-backups" o "b2:coffe-backups") y rclone está instalado,
#      sincroniza el dump. Si no, solo deja el log.
#
# Nunca imprime contenido de la DB ni secretos; solo nombres de archivo.
set -euo pipefail

REPO_DIR="${REPO_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"   # override si el script vive fuera del repo
# (p. ej. instalación operativa en ~/coffee/ops antes del release que lo trae al repo)
cd "$REPO_DIR"

COMPOSE="${COMPOSE:-docker compose -f docker-compose.prod.yml}"   # override para pruebas locales
# Comando de dump completo; por defecto usa el contenedor postgres del stack.
# Override para pruebas locales con podman:
#   DUMP_CMD="podman exec -i postgres pg_dump -U coffee coffeedb" ./scripts/backup-db.sh
DUMP_CMD="${DUMP_CMD:-$COMPOSE exec -T postgres pg_dump -U coffee coffeedb}"
BACKUP_DIR="${BACKUP_DIR:-$REPO_DIR/backups}"
BACKUP_KEEP_DAYS="${BACKUP_KEEP_DAYS:-7}"
BACKUP_REMOTE="${BACKUP_REMOTE:-}"   # p ej. r2:coffe-backups (decisión pendiente)

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
STAMP="$(date +%F_%H%M)"
OUT="$BACKUP_DIR/coffeedb-$STAMP.sql.gz"

echo "→ pg_dump → $OUT"
$DUMP_CMD | gzip > "$OUT"
chmod 600 "$OUT"

# Sanity: el dump no debe estar vacío ni truncado
SIZE=$(stat -c%s "$OUT" 2>/dev/null || echo 0)
if [ "$SIZE" -lt 1024 ]; then
  echo "ERROR: dump sospechosamente pequeño ($SIZE bytes) — ¿la DB está viva?" >&2
  rm -f "$OUT"
  exit 1
fi
echo "  ok ($((SIZE / 1024)) KB)"

echo "→ retención: borrando dumps con más de $BACKUP_KEEP_DAYS días"
find "$BACKUP_DIR" -name 'coffeedb-*.sql.gz' -mtime +"$BACKUP_KEEP_DAYS" -delete -print | sed 's/^/  borrado: /' || true

if [ -n "$BACKUP_REMOTE" ]; then
  if command -v rclone > /dev/null 2>&1; then
    echo "→ copia off-machine: $BACKUP_REMOTE"
    rclone copy "$OUT" "$BACKUP_REMOTE" --max-age 1d
    echo "  ok"
  else
    echo "AVISO: BACKUP_REMOTE definido pero rclone no está instalado — copia off-machine omitida" >&2
  fi
else
  echo "→ off-machine omitido (BACKUP_REMOTE sin definir — decisión pendiente en el plan)"
fi

echo "Listo: $(ls -1t "$BACKUP_DIR"/coffeedb-*.sql.gz 2>/dev/null | head -3)"