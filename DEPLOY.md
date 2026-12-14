# DEPLOY.md — wake-agent (máquina de producción)

> **Estado (2026-12-03): sitio desplegado y corriendo 24/7 — v1.2.5 (web)
> + v1.2.3 (backend).**
> - Acceso privado (solo tailnet): **https://wake-agent.taile51409.ts.net**
> - Google login ✅ (verificado en vivo 2026-11-26)
> - Flujo de pago manual ✅ — pagos fuera de la app (Rappi Link PSE);
>   botón de pago **oculto** en producción
>   (`NEXT_PUBLIC_PAYMENTS_ENABLED=false`); panel admin con «Marcar pagada»
>   y «Cancelar pedido»
> - Sweeper activo — cancela órdenes `confirmed` sin pagar tras
>   `ORDER_HOLD_MINUTES` (default 120 min) y restaura stock
> - Wompi (`WOMPI_*`) sigue en el `.env` del backend pero **apagado** para
>   este flujo (`NEXT_PUBLIC_PAYMENTS_ENABLED=false`); reactivar si cambia
> - Túnel rápido deshabilitado; el acceso público es el tunnel nombrado:
>   `https://beardtisan.com` (sección
>   [Acceso público](#acceso-público-cloudflare-tunnel-ejecutado-2026-12-14)).
>
> El setup one-time ya se hizo (sección [Setup one-time](#setup-one-time-hecho-el-2026-11-20));
> queda documentado para poder reconstruir la máquina desde cero.

---

## La máquina: wake-agent

| | |
|---|---|
| **OS** | Arch Linux (kernel 7.2), headless, encendida **24/7** (enciende a `ia-server`) |
| **CPU / RAM** | 2 cores / 3.6 GB + `zram0` (1.8 GB de swap comprimido, ya venía configurado) |
| **Disco** | ~447 GB (sobrado) |
| **Tailscale** | tailnet `taile51409`, IP `100.88.121.28`, hostname estable `wake-agent.taile51409.ts.net` |
| **Acceso** | `ssh bfprietoc@wake-agent` (desde cualquier máquina del tailnet) |
| **sudo** | pide password (el usuario está en `wheel`) |

> La máquina **no se instaló para este proyecto**: ya existía con Arch +
> Tailscale. El plan original ("instalar Ubuntu en una PC vacía") quedó
> obsoleto; si hay que reinstalar el sistema, ver
> [Reconstruir desde cero](#reconstruir-desde-cero-si-la-máquina-muere).
>
> ⚠️ `wake-agent` es crítica: enciende a `ia-server`. No tocar servicios
> existentes (sshd, tailscaled, NetworkManager, …).

---

## Arquitectura

```
Visitante (tailnet) ──► https://wake-agent.taile51409.ts.net
                        │  (tailscale serve; HTTPS lo gestiona Tailscale)
                        ▼
                  localhost:80 ──► Caddy
                        ├─ /api/*  → api:8080   (backend Go)
                        └─ resto   → web:3000   (Next.js)
                  + postgres:5432 · redis:6379  (solo red interna de Docker)
```

La puerta de entrada pública ya existe: `https://beardtisan.com` → Cloudflare
Tunnel (conexión saliente, sin puertos abiertos) → el mismo `localhost:80`.

**RAM:** en reposo el stack usa ~1.5 GB; los builds (Go + Next.js) pican más
alto — el `zram0` de 1.8 GB es la red de seguridad, y el `docker system
prune` por deploy es obligatorio (lo hace `deploy.sh`).

---

## Setup one-time (hecho el 2026-11-20)

### 1. Docker (pacman, no `get.docker.com`)

```bash
sudo pacman -Sy docker docker-compose docker-buildx
sudo systemctl enable --now docker
sudo usermod -aG docker bfprietoc   # aplica en la siguiente sesión SSH
```

- **`docker-buildx` es obligatorio**: el Dockerfile del backend usa
  `RUN --mount=type=cache` (feature de BuildKit). Sin buildx, compose avisa
  *"buildx Docker CLI plugin not found: falling back to the classic builder"*
  y el build del backend falla. El Dockerfile del web no lo necesita.
- **`pacman -Sy`** (con la `-y`): si al instalar aparecen 404 en paquetes
  nuevos, **no es un mirror caído** — la base de datos local está desactualizada
  (Arch es rolling: los mirrors borran las versiones viejas). Sincronizar y
  reintentar resuelve.

### 2. Acceso a GitHub (deploy keys de solo lectura, una por repo)

GitHub no permite la misma deploy key en dos repos → se generaron **dos**
claves en la máquina:

| Clave | Repo |
|---|---|
| `~/.ssh/id_ed25519_github_coffee` | `bfprietoc/CoffeeProyect-web` |
| `~/.ssh/id_ed25519_github_coffee_api` | `bfprietoc/CoffeeProyect` |

Ambas están registradas como deploy key *"wake-agent (deploy, read-only)"*
en cada repo (Settings → Deploy keys; se pueden revocar en cualquier momento).
Solo permiten `git clone`/`pull`: **no hay forma de empujar desde la PC**.

> Nota (2026-11-22): ambos repos son **públicos** (el web pasó a público
> para poder proteger `main` con rules; GitHub no lo permite en repos
> privados del plan Free). Las deploy keys ya no son necesarias, pero se
> conservan (inofensivas).

`~/.ssh/config` en wake-agent:

```
# Deploy keys de solo lectura (una por repo). GitHub rechaza la que no
# corresponde y acepta la registrada para el repo que se está clonando.
Host github.com
  IdentityFile ~/.ssh/id_ed25519_github_coffee
  IdentityFile ~/.ssh/id_ed25519_github_coffee_api
```

> ⚠️ El patrón `Host github.com:owner/repo` **no funciona**: git invoca a ssh
> con el hostname `github.com` solo (el `:owner/repo` va en el comando, no en
> el host). La solución es presentar las dos claves para `github.com`:
> GitHub descarta la que no le corresponde al repo y acepta la correcta.

### 3. Clonar los repos (lado a lado)

El layout importa: el compose del front referencia `../CoffeeProyect`.

```bash
mkdir -p ~/coffee && cd ~/coffee
git clone git@github.com:bfprietoc/CoffeeProyect.git
git clone git@github.com:bfprietoc/CoffeeProyect-web.git
```

```
~/coffee/
├── CoffeeProyect/        (backend Go)
└── CoffeeProyect-web/    (front; el compose y deploy.sh viven acá)
```

**Ambos repos quedan en `main`** (la rama de producción): no cambies de
rama en la PC — `deploy.sh` hace pull de `main`.

### 4. Secretos (`.env`)

Creado **en la máquina** (`~/coffee/CoffeeProyect-web/.env`, `chmod 600`,
nunca se versiona). Basado en `.env.production.example`:

| Variable | Valor | Nota |
|---|---|---|
| `JWT_SECRET` | 32 bytes aleatorios (hex) | **Requerido**; firma/verifica los tokens |
| `ADMIN_API_KEY` | 32 bytes aleatorios (hex) | **Requerido**; sin ella el backend deshabilita `/admin` |
| `POSTGRES_PASSWORD` | 16 bytes aleatorios (hex) | Solo red interna de Docker |
| `NEXT_PUBLIC_SITE_URL` | `https://beardtisan.com` | Se **hornea en el build** de la imagen web — actualizado y redeployado con v1.4.0 |

### 4.1 Secretos opcionales (features)

Se hornean/pasan solo si están definidos — las `NEXT_PUBLIC_*` se hornean en
el build de la imagen web (y se copian al bundle: **no son secretos**), las
del backend se leen en runtime.

| Variable | Valor | Nota |
|---|---|---|
| `GOOGLE_CLIENT_ID` | `xxx.apps.googleusercontent.com` | Login con Google: backend valida el ID token vía JWKS |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | (mismo valor que arriba) | Se hornea en el build; sin ella el botón de Google no aparece |
| `WOMPI_PUBLIC_KEY` | `pub_test_…` / `pub_prod_…` | Pagos Wompi (Web Checkout) — ver [Fase B](SETUP_GUIDE.md) |
| `WOMPI_INTEGRITY_SECRET` | sandbox/producción | SOLO servidor; firma los pagos en checkout |
| `WOMPI_EVENT_SECRET` | sandbox/producción | SOLO servidor; valida los webhooks |
| `NEXT_PUBLIC_PAYMENTS_ENABLED` | `false` | Botón de pago visible en el front (se hornea) — **false en producción** (flujo manual) |
| `PUBLIC_BASE_URL` | `https://wake-agent.taile51409.ts.net` | Redirect del checkout (opcional; si falta, Wompi muestra su página de éxito) |
| `ORDER_HOLD_MINUTES` | `120` (opcional) | Minutos de retención de stock sin pagar antes de cancelar automáticamente y restaurarlo. `0` = deshabilitar |

> Todas opcionales: sin ellas, el sitio funciona con email/login pero sin
> botón de pago/login de Google (y el backend responde 503 con mensaje
> amable). Ver [SETUP_GUIDE.md](./SETUP_GUIDE.md) para el setup completo.

### 5. Primer deploy + datos iniciales

```bash
cd ~/coffee/CoffeeProyect-web && ./deploy.sh
```

El primer deploy tarda ~10 min (compila Go y hace el build de Next.js en 2
cores). Qué hace (ver [Operación diaria](#operación-diaria)): `git pull` de
ambos repos → backup `pg_dump` (se omite el primer deploy, no hay datos) →
`docker compose up -d --build` → caddy reload → `docker system prune`.

**La API auto-migra la DB al arrancar, pero NO carga datos.** El catálogo
inicial se carga una sola vez (es idempotente, repetir no rompe nada):

```bash
docker compose -f docker-compose.prod.yml exec -T postgres psql -U coffee -d coffeedb \
  < ../CoffeeProyect/migrations/seed.sql
# → INSERT 0 5 (productores) + 5 (fincas) + 5 (cafés)
```

**Verificación:**

```bash
docker compose -f docker-compose.prod.yml ps
# → 5 servicios: postgres/redis/api healthy, web y caddy up

curl -s http://localhost/api/health          # → {"status":"ok"}
curl -s http://localhost/api/coffees | head  # → los 5 cafés seed
curl -sI http://localhost | head -1          # → HTTP/1.1 200 OK
```

### 6. Acceso privado: `tailscale serve`

Tailscale ya estaba instalado y corriendo en la máquina (es el acceso SSH
mismo). Para exponer el sitio al tailnet:

```bash
sudo tailscale serve --bg http://localhost:80
# → https://wake-agent.taile51409.ts.net  (tailnet only)
```

- El **puerto en el target es obligatorio**: `http://localhost` sin puerto
  falla con *"port required for localhost target"*.
- La URL es el **hostname estable**, no la IP: el certificado TLS es para el
  hostname, y `https://100.88.121.28` falla en TLS
  (*"tlsv1 alert internal error"*).
- Solo lo ven los miembros del tailnet; no se abre ningún puerto.
- `tailscale serve` sobrevive a reinicios (lo gestiona `tailscaled`).

Con esto el sitio quedó **en producción privada** (2026-11-20).

---

## Acceso público: Cloudflare Tunnel (ejecutado 2026-12-14)

Estado: **`https://beardtisan.com`** (+ `www`) resuelve desde internet vía tunnel nombrado de Cloudflare, con
certificado gestionado por Cloudflare. El acceso privado por Tailscale
(`http://100.88.121.28`) sigue paralelo.

El tunnel abre una **conexión saliente** desde wake-agent hacia Cloudflare:
no se abre ningún puerto, funciona tras CGNAT. Apunta al mismo `localhost:80`
(Caddy) que el acceso Tailscale.

### Estado actual (para operar)

- Binario: `~/.local/bin/cloudflared` (instalación userland — **no hay sudo**
  passwordless en wake-agent; no usar `pacman` ni `/etc/cloudflared`)
- Tunnel: `beardtisan` (id `c9340009-88b1-44a2-aa27-e1cfed3b0c90`); credenciales
  en `~/.cloudflared/<TUNNEL_ID>.json`; cert de cuenta en `~/.cloudflared/cert.pem`
- Config: `~/.cloudflared/config.yml` — ingress `beardtisan.com` y
  `www.beardtisan.com` → `http://localhost:80`, catch-all 404
- Servicio: unidad de usuario `coffee-tunnel.service` →
  `cloudflared tunnel run beardtisan` (Restart=on-failure). Operación:
  `systemctl --user status|restart coffee-tunnel`; logs:
  `journalctl --user -u coffee-tunnel -f`
- Verificación: `curl -I https://beardtisan.com` → 200 + cert válido; y
  `https://beardtisan.com/api/health` → `{"status":"ok"}`

### Cómo se llegó (referencia / reconstrucción)

```bash
# login (URL → navegador del dueño → pegar el código en la terminal):
cloudflared tunnel login
cloudflared tunnel create beardtisan      # → ~/.cloudflared/<TUNNEL_ID>.json
cloudflared tunnel route dns beardtisan beardtisan.com
cloudflared tunnel route dns beardtisan www.beardtisan.com
```

`~/.cloudflared/config.yml`:

```yaml
tunnel: <TUNNEL_ID>
credentials-file: /home/bfprietoc/.cloudflared/<TUNNEL_ID>.json
ingress:
  - hostname: beardtisan.com
    service: http://localhost:80
  - hostname: www.beardtisan.com
    service: http://localhost:80
  - service: http_status:404
```

Unidad de usuario (`~/.config/systemd/user/coffee-tunnel.service`):

```ini
[Service]
ExecStart=%h/.local/bin/cloudflared tunnel run beardtisan
Restart=on-failure
RestartSec=5
```

### Pitfalls encontrados (no repetir)

- **`route dns` no puede editar registros existentes** (error 1003): si hay
  CNAME obsoletos del mismo nombre, hay que borrarlos primero en
  dash.cloudflare.com → DNS → Records. Borrar el tunnel NO borra sus CNAME.
- **Propagación del registro .com**: un dominio recién registrado tarda ~2-3 h
  en dejar de devolver NXDOMAIN en los gTLD; mientras tanto el tunnel puede
  estar conectado y el dominio aún no resolver.
- **Ortografía del hostname**: un typo al rutear DNS deja CNAME basura
  (`<typo>.<dominio>`); limpiarlos del dashboard.
- En wake-agent el quick tunnel viejo vivía bajo el nombre de unidad
  `coffee-tunnel.service`; al convertir a permanente, `enable --now` NO
  reinicia una unidad ya activa → hacer `systemctl --user restart` explícito.
- `NEXT_PUBLIC_SITE_URL` se hornea en build: cambiarla exige redeploy de web.

---

## Operación diaria

### Releases (feature → develop → PR de release → `main` + tag)

El trabajo diario se hace en **`develop`** (ambos repos); el CI corre en
`main`, `develop` y PRs. Desde el 2026-11-22, `main` está **protegida**
en ambos repos (ruleset `proteger-main`): PR obligatorio, checks
`quality`+`e2e` (web), sin force push ni borrado — **no se puede hacer
push directo a `main`** (ni desde la laptop).

Cuando algo está listo para producción:

1. En tu laptop, en cada repo con cambios — PR de feature → `develop`:
   ```bash
   git checkout -b feature/xxx develop
   # ... trabajo + tests ...
   git push -u origin feature/xxx
   gh pr create --base develop          # CI verde →
   gh pr merge <n> --squash --delete-branch
   ```
2. PR de release `develop` → `main` (el CI corre sobre main):
   ```bash
   gh pr create --base main             # esperar quality + e2e verdes
   gh pr merge <n> -r                   # rebase (la API no expone ff)
   git fetch && git checkout develop
   git reset --hard origin/main && git push -f origin develop  # alinear
   git tag -a v1.2.0 -m "Ronda X: resumen" && git push origin v1.2.0
   ```
3. En **wake-agent**:

```bash
cd ~/coffee/CoffeeProyect-web && ./deploy.sh
```

`deploy.sh` hace, en orden: `git pull --ff-only` de ambos repos →
backup `pg_dump` a `backups/` (si ya hay stack) →
`docker compose up -d --build` (reconstruye solo lo que cambió) →
`caddy reload` (forzado: Caddy no detecta el reemplazo del archivo montado)
→ `docker system prune -f` (imágenes viejas; con 3.6 GB de RAM no es opcional).

Los tags (`v1.0.0`, `v1.1.0`, ...) marcan cada release: qué contenía cada
versión y a dónde volver en un rollback.

### Rollback

Recomendado — revertir en `develop` y pasar por el flujo de release
(desde 2026-11-22 `main` está protegida: no hay push directo):

```bash
git checkout develop
git revert <commit-malo>        # o: git revert v1.0.0..v1.1.0 (toda la release)
git push origin develop
gh pr create --base main        # CI verde → gh pr merge <n> -r
# ... alinear develop con main (ver "Releases") y tag si corresponde
# en wake-agent:
cd ~/coffee/CoffeeProyect-web && ./deploy.sh
```

Alternativa — quedarse en la release anterior, directo en wake-agent:

```bash
git checkout v1.0.0             # el tag al que quieres volver
docker compose -f docker-compose.prod.yml up -d --build
# para volver a deploys normales después:
git checkout main && git pull --ff-only
```

Los datos no se tocan en ninguno de los dos: viven en el volume `pg_data`,
no en la imagen.

### Levantar y bajar el stack a mano (manual deployment)

Para detener o arrancar el proyecto **sin desplegar una versión nueva**
(liberar RAM, probar cambios locales):

```bash
cd ~/coffee/CoffeeProyect-web   # en wake-agent; en la máquina de desarrollo, la ruta del repo

# Apagar (conserva los datos en los volumes)
docker compose -f docker-compose.prod.yml down

# Arrancar (los datos vuelven intactos)
docker compose -f docker-compose.prod.yml up -d

# Arrancar reconstruyendo imágenes (tras cambios de código en web o backend)
docker compose -f docker-compose.prod.yml up -d --build
```

- Con el stack arriba, el sitio está en **http://localhost** (Caddy `:80`)
  y en `https://wake-agent.taile51409.ts.net` (tailscale serve).
- `down` libera el puerto 80 y ~1–1.5 GB de RAM; **no** pierde datos.
- ⚠️ `down -v` **sí borra los datos** (los volumes): solo si quieres empezar de cero.

En la **máquina de desarrollo** además hay servicios systemd para el día a día
(no existen en wake-agent):

```bash
systemctl --user stop coffee-api coffee-web      # apagar
systemctl --user start coffee-api coffee-web     # arrancar
systemctl --user is-active coffee-api coffee-web # estado
```

`coffee-web` corre con `next start` (compilado, sin hot-reload); para **editar
código** del front se usa `npm run dev` con `coffee-api` arriba.

Regla simple:
- Probar producción / ensayar el deploy → stack Docker.
- Editar código del día a día → `coffee-api` + `npm run dev`.

### Estado y logs

```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f api    # o web / caddy
docker stats                                              # RAM/CPU en vivo
```

### Backups y restauración

Cada deploy guarda `backups/coffeedb-<fecha_hora>.sql.gz` (son la única
copia de los datos). Restaurar un backup:

```bash
gunzip -c backups/coffeedb-<fecha_hora>.sql.gz \
  | docker compose -f docker-compose.prod.yml exec -T postgres psql -U coffee -d coffeedb
```

### Disco

```bash
docker system df        # imágenes vs. espacio en uso
# Si crece: docker system prune -f  (deploy.sh ya lo hace en cada deploy)
```

### Backups de la DB (diario, desde el 2026-12-14)

Timer systemd de usuario en wake-agent (`coffee-backup.timer`, 04:00,
`Persistent=true` con catch-up) que corre `scripts/backup-db.sh`:

- `pg_dump` del contenedor postgres → `backups/coffeedb-<fecha_hora>.sql.gz`
- Sanity check (dump < 1 KB se descarta y el servicio falla)
- Retención: borra dumps con más de 7 días
- Copia off-machine opcional vía `BACKUP_REMOTE` + rclone (decisión pendiente
  en `PRODUCTION_PLAN.md` Fase 2)

Además, `deploy.sh` siempre hace su propio backup antes de cada deploy
(mismo directorio, nombre con stamp — no se pisan).

Comandos útiles en wake-agent:

```bash
systemctl --user list-timers coffee-backup.timer   # próxima corrida
systemctl --user start coffee-backup.service       # correr uno a mano
journalctl --user -u coffee-backup.service -n 20   # ver qué pasó
```

**Restore** (probado el 2026-12-14 con dump real en contenedor desechable):

```bash
# 1. levantar un postgres desechable (NO tocar el de producción)
docker run -d --name pg-restoretest \
  -e POSTGRES_DB=restoretest -e POSTGRES_USER=coffee -e POSTGRES_PASSWORD=coffee \
  docker.io/library/postgres:16-alpine
sleep 6
# 2. restaurar
 gunzip -c ~/coffee/CoffeeProyect-web/backups/<file>.sql.gz | \
  docker exec -i pg-restoretest psql -q -U coffee -d restoretest -v ON_ERROR_STOP=1
# 3. verificar conteos
 docker exec -i pg-restoretest psql -U coffee -d restoretest -t -c \
  "SELECT (SELECT count(*) FROM coffees), (SELECT count(*) FROM orders), (SELECT count(*) FROM users)"
# 4. limpiar
docker rm -f pg-restoretest
```

Para restaurar **sobre la DB de producción** (pérdida de datos recientes —
solo con decisión explícita del dueño):

```bash
gunzip -c backups/<file>.sql.gz | \
  docker compose -f docker-compose.prod.yml exec -T postgres \
  psql -U coffee -d coffeedb -v ON_ERROR_STOP=1
```

> ⚠️ Gotcha operativo: el user-manager de systemd cachea los grupos del
> usuario al arrancar. Si se añade el usuario a un grupo nuevo (p. ej.
> `docker`) y los servicios user-tier fallan con *permission denied*, hay
> que reiniciar el manager: `loginctl terminate-user $USER` (revive solo,
> con `Linger=yes`; los servicios habilitados arrancan de nuevo).

---

## Solución de problemas

| Síntoma | Causa probable / arreglo |
|---|---|
| 404 en paquetes nuevos al `pacman -S` | No es el mirror: la DB local está vieja (rolling release, los mirrors borran versiones). `sudo pacman -Sy` y reintentar |
| Build del backend falla: *"buildx Docker CLI plugin not found"* | Falta el plugin BuildKit: `sudo pacman -S docker-buildx` (el Dockerfile del backend usa `RUN --mount=type=cache`) |
| El build muere con OOM (contenedor `api` o `web` no arranca) | Swap caído: `free -h` debe mostrar ~1.8 GB (`zram0`). Si está, el build va lento pero termina; revisa `dmesg \| grep -i oom` |
| Nada escucha en `:80` | `sudo ss -tlnp \| grep :80` — algo lo ocupa; detenerlo y `docker compose -f docker-compose.prod.yml up -d` |
| Cambié el `Caddyfile` y no se refleja | `docker compose -f docker-compose.prod.yml exec caddy caddy reload --config /etc/caddy/Caddyfile` (`deploy.sh` ya lo hace) |
| `tailscale serve` falla: *"port required for localhost target"* | El puerto es obligatorio: `sudo tailscale serve --bg http://localhost:80` |
| `https://100.88.121.28` falla en TLS (*"tlsv1 alert internal error"*) | Usar el hostname estable `https://wake-agent.taile51409.ts.net`: el certificado es para el hostname, no para la IP |
| `git clone`/`pull` en wake-agent: *"Permission denied (publickey)"* | Revisar `~/.ssh/config` (dos `IdentityFile` bajo `Host github.com`) y que las deploy keys no estén revocadas (Settings → Deploy keys en cada repo) |
| La PC se reinició y el sitio no responde | Todo debería volver solo (`restart: unless-stopped`). Verificar `docker compose -f docker-compose.prod.yml ps`, `systemctl status tailscaled` (y `cloudflared` cuando exista); si un contenedor no subió, `docker compose -f docker-compose.prod.yml up -d` |
| `deploy.sh` falla en `git pull --ff-only` | No debe haber cambios locales en la PC. Si los hay: `git checkout -- .` (en el repo que falla) y repetir |
| El tunnel no levanta | `systemctl --user status coffee-tunnel` y `journalctl --user -u coffee-tunnel -n 50` |
| El sitio va lento en picos de tráfico | Normal en esta máquina (2 cores); `docker stats` muestra quién consume. El stack en reposo usa ~1.5 GB |

---

## Reconstruir desde cero (si la máquina muere)

1. **Máquina nueva** → Arch Linux headless + Tailscale unido al tailnet
   `taile51409` (o cualquier distro: los pasos de Docker cambian a
   `get.docker.com`, lo demás es igual). Asegurar que tiene swap suficiente
   (`zram` o archivo de ~2 GB).
2. **Docker**: `sudo pacman -Sy docker docker-compose docker-buildx`
   (+ `systemctl enable --now docker`, usuario al grupo `docker`).
3. **Claves GitHub**: generar dos claves nuevas en la máquina y registrarlas
   como deploy keys de solo lectura (una por repo); el `~/.ssh/config` va
   como en la sección 2. (Las claves viejas de wake-agent se revocan.)
4. **Clonar** los dos repos en `~/coffee/` (ambos quedan en `main`).
5. **`.env`**: nuevo, con secretos generados en la máquina. (Opcional:
   reutilizar los `JWT_SECRET`/`POSTGRES_PASSWORD` viejos si se quiere que
   los tokens y la contraseña de DB sigan siendo válidos.)
6. **`./deploy.sh`** + seed (o restaurar el último backup si ya había datos).
7. **`sudo tailscale serve --bg http://localhost:80`** → el sitio vuelve a
   estar en `https://<host-nuevo>.taile51409.ts.net`.
8. Si ya hay dominio: recrear el tunnel de Cloudflare (se crea uno nuevo y
   `route dns` re-apunta el dominio; el tunnel es por cuenta, no por máquina).

El código siempre vive en GitHub; la máquina es intercambiable.
