---
name: deploy
description: Desplegar CoffeeProyect-web en producción (wake-agent, self-hosted vía Tailscale) — pull, backup pg_dump, docker compose build+up, verificación y rollback. Usar cuando el usuario pida "desplegar", "deploy", "subir a producción", "actualizar el server" o similar. Requiere aprobación del dueño y verificación Tailscale interactiva.
---

# Deploy a wake-agent (producción)

Stack de producción: máquina **wake-agent** (homelab, 4 GB RAM), accesible
solo por Tailscale. Todo vive en `~/coffee/`:

```
~/coffee/
├── CoffeeProyect-web/        # este repo + docker-compose.prod.yml + .env (chmod 600)
│   └── backups/              # pg_dump automáticos (gitignored)
└── CoffeeProyect/            # backend Go (se despliega junto, deploy.sh hace pull de ambos)
```

Servicios (docker compose): `caddy` (:80, reverse proxy + HTTPS), `web`
(Next.js), `api` (Go :8080), `postgres`, `redis`. La app se alcanza por Tailscale
en `http://100.88.121.28` (o el hostname `wake-agent`).

**Reglas duras**:
- wake-agent es crítico: **no tocar otros servicios** de la máquina.
- **Nunca imprimir valores del `.env`** de producción.
- El deploy requiere aprobación explícita del dueño.
- SSH por Tailscale exige **verificación interactiva**: el primer intento
  imprime una URL `https://login.tailscale.com/a/<code>` que **el dueño debe
  abrir y aprobar** desde su navegador. No hay forma de saltearse esto.

## Pasos

1. **Precheck local** (desde el repo):

   ```bash
   git fetch origin
   git log --oneline origin/main -3          # ¿el tag/commit a desplegar está?
   gh pr checks <release-PR>                  # CI verde antes de desplegar
   ```

   Si aún no hay release en `main`, hacer primero la skill `release`.

2. **Conectar** (en background si la aprobación tarda; el dueño aprueba el
   enlace en su navegador):

   ```bash
   nohup ssh -o ConnectTimeout=30 -o ServerAliveInterval=15 \
     -o ServerAliveCountMax=40 bfprietoc@wake-agent \
     'set -e; cd ~/coffee/CoffeeProyect-web; git checkout main; git pull --ff-only; ./deploy.sh' \
     > /tmp/deploy-wake.log 2>&1 &
   ```

   Vigilar el log hasta que el proceso termine (`ps -p <pid>`). El build de
   Next.js en la máquina de 4 GB tarda ~4–6 min en total.

3. **Qué hace `deploy.sh`** (idempotente, ya existe en el repo):
   - `git pull --ff-only` de web **y** backend
   - backup `pg_dump` → `backups/coffeedb-<stamp>.sql.gz` (si hay stack previo)
   - `docker compose -f docker-compose.prod.yml up -d --build`
   - `restart` explícito de `caddy` (no `reload`): tras `git pull` el bind-mount del
     Caddyfile apunta al inode viejo y `caddy reload` releería el archivo viejo
     (pitfall capturado el 16-dic: headers/logs no aplicaban hasta restart)
   - `docker system prune -f` (obligatorio en 4 GB)

4. **Verificación post-deploy** (desde la máquina local):

   ```bash
   for r in / /coffees /admin /cart; do
     curl -s -o /dev/null -w "$r → %{http_code}\n" -m 15 http://100.88.121.28$r
   done
   curl -s http://100.88.121.28/ | grep -o "<title>[^<]*" | head -1
   ```

   Todas esperadas: 200. El título debe coincidir con la versión desplegada.

   En el server (si hace falta): `docker compose -f docker-compose.prod.yml ps`
   → todos `Up`/`Healthy`, y `docker compose logs --tail 50 web api`.

5. **Reportar al dueño**: versión, servicios, rutas verificadas, y recordatorio
   de que él debe validar visualmente + el flujo de pago manual en `/admin`.

## Backups de la DB

Desde el 2026-12-14 hay un **backup diario automático** en wake-agent
(`coffee-backup.timer`, 04:00, `scripts/backup-db.sh` → `backups/`,
retención 7 días) + el backup pre-deploy que hace `deploy.sh`. Antes de
cualquier operación riesgosta (rollback, migración, restore) verificar
que el backup del día existe:

```bash
ssh bfprietoc@wake-agent 'ls -lt ~/coffee/CoffeeProyect-web/backups/ | head -3'
```

El procedimiento completo de restore (desechable y sobre producción) está
en `DEPLOY.md` sección "Backups de la DB". Restore sobre producción =
pérdida de datos recientes → **siempre confirmar con el dueño antes**.

## Rollback

```bash
ssh bfprietoc@wake-agent
cd ~/coffee/CoffeeProyect-web
git checkout <tag-anterior>       # ej. v1.3.0
./deploy.sh                       # rebuild + backup previo automático
```

Si hubo migración de BD destructiva, restaurar el backup generado por ese
deploy (listar primero):

```bash
ls -t backups/ | head             # elegir el .sql.gz
gunzip -c backups/<file>.sql.gz | docker compose -f docker-compose.prod.yml exec -T postgres psql -U coffee coffeedb
```

⚠️ Restaurar backup **pérdida de datos recientes**: confirmar con el dueño antes.

## Solución de problemas

| Síntoma | Causa / arreglo |
|---|---|
| SSH pide `login.tailscale.com/a/...` y expira | Reintentar: genera enlace nuevo; el dueño debe aprobar rápido |
| `git pull --ff-only` falla en el server | Alguien commiteó encima; `git -C ~/coffee/CoffeeProyect-web status` y resolver a mano |
| Build de web se mata (OOM) | La máquina tiene 4 GB; revisar `docker system prune -f` y no correr builds en paralelo |
| Colores viejos en el navegador tras deploy | Cache del navegador; assets están hasheados — hard refresh (Ctrl+Shift+R) |
| `/api/*` 502 | `docker compose logs api`; el web depende de `api` healthy |