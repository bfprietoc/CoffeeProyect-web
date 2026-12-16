# Auditoría de seguridad — Beardtisan / CoffeeProyect

> **Fecha:** 2026-12-16 · **Alcance:** repo web (Next.js), repo backend (Go),
> Postgres, Redis, Caddy, Cloudflare Tunnel, backups.
> **Método:** `govulncheck` (Go), `npm audit` (web + prod), revisión de código
> (auth, middleware, SQL, CORS, secretos), revisión de config (compose,
> permisos, headers en producción) y revisión de tráfico real (logs api,
> Cloudflare).

## Resumen ejecutivo

El stack **no estaba roto**, pero tenía agujeros de higiene que un escaneo
encuentra el primer día: dependencia con CVE crítico en runtime, comparación
de la llave admin en tiempo variable, CORS abierto por defecto, sin rate
limit en login, sin cabeceras de seguridad y sin access logs. Todos los
hallazgos accionables quedaron **corregidos** en esta ronda (PRs de
hardening); los riesgos aceptados quedan documentados abajo con su
justificación.

## Hallazgos y estado

| # | Severidad | Área | Hallazgo | Estado |
|---|---|---|---|---|
| 1 | Crítica | Backend deps | `golang.org/x/crypto@v0.21.0` — 21 hallazgos de govulncheck (llamados por el código, vía bcrypt/ssh) | **Corregido**: bump a `v0.52.0` |
| 2 | Media | Backend auth | `RequireAdmin` comparaba `X-Api-Key` con `!=` (timing side-channel) | **Corregido**: `crypto/subtle.ConstantTimeCompare` |
| 3 | Media | Backend CORS | `CORS_ORIGIN` default `*` (cualquier sitio puede llamar la api cross-origin) | **Corregido**: default same-origin (sin cabeceras CORS); `CORS_ORIGIN` explícito para dev |
| 4 | Media | Backend auth | Sin límite de intentos en `/auth/register`, `/auth/login`, `/auth/google` (brute-force) | **Corregido**: `middleware.RateLimit(10/min por IP)` en los tres; `/auth/refresh` exige JWT válido y no se limita |
| 5 | Media | Infra | Sin cabeceras de seguridad (HSTS, nosniff, X-Frame-Options, Referrer-Policy) — verificado con `curl -I` | **Corregido**: Caddy las agrega a toda respuesta |
| 6 | Media | Infra | Caddy sin access logs → sin forense de "quién pidió qué" | **Corregido**: `log /data/access.log` con rotación 10 MB × 3 |
| 7 | Crítica (dev-only) | Web deps | `shadcn` en `dependencies` arrastraba `ts-morph` con CVE crítico; `npm audit` prod: 5 vulns (1 crítica) | **Corregido**: movido a `devDependencies`; `npm audit --omit=dev` = **0** |
| 8 | Media | Backend toolchain | govulncheck reportaba vulns de la **stdlib** llamadas por el código (`net/http`, `crypto/x509`…); los fixes solo existen en 1.26.x | **Resuelto (16-dic)**: toolchain local go1.26.12 (`mise.toml`), imagen `golang:1.26-alpine`, CI `go-version: "1.26"`. Re-scan: **0 llamadas**; las 4 restantes están en módulos que el código no llega a llamar |
| 9 | Baja | Web auth | Refresh token en `localStorage` (robable bajo XSS) | **Aceptado**: no hay `dangerouslySetInnerHTML` en `src/`; access token solo en memoria; refresh con expiración + rotación. Mejora futura: cookie `httpOnly` |
| 10 | Baja | Backend auth | Refresh JWT stateless: sin revocación server-side antes de expirar | **Aceptado**: riesgo acotado por expiración corta; lista de revocación en Redis sería el paso siguiente |
| 11 | Baja | Cache | Redis sin contraseña | **Aceptado**: Redis solo existe en la red interna del compose (sin puerto publicado) |
| 12 | — | DB | Postgres sin puerto publicado; solo Caddy expone `:80` (verificado en `docker-compose.prod.yml`) | **OK** |
| 13 | — | Backend auth | bcrypt cost 12 | **OK** |
| 14 | — | Backend SQL | `fmt.Sprintf` solo arma **nombres de columna** de whitelist; los valores van como placeholders `$n` | **OK** (revisado) |
| 15 | — | Pagos | Firma de integridad del Web Checkout computada server-side; webhooks verificados con el event secret; el secreto nunca llega al front | **OK** |
| 16 | — | Secretos | `.env` en 600; backups descubiertos en **644/755** (legibles por cualquier usuario de la máquina) | **Corregido**: `chmod 700/600` aplicado en el server + `backup-db.sh` ahora hace `chmod` al crear carpeta y dump. Pendiente del dueño: rotar `ADMIN_API_KEY` (se expuso en claro una vez) |
| 17 | Baja | Infra | Sin CSP estricta (Next inyecta scripts inline) | **Pendiente**: CSP con nonces es trabajo futuro; hoy cubiertos por nosniff/XFO/CF |
| 18 | — | Tráfico | 24 h de tráfico real (≈4 k requests en CF, 8.5 k `/health` internos): **cero** `/admin`, **cero** logins fallidos, **cero** pedidos anónimos — sin signos de escaneo o abuso | **OK** (monitorear) |

## Acciones pendientes del dueño

- [ ] Rotar `ADMIN_API_KEY` — **diferida por decisión del dueño (16-dic)**: runbook con pasos, verificación y rollback en [`SECURITY_RUNBOOK.md`](SECURITY_RUNBOOK.md).
- [x] Actualizar toolchain Go local y re-correr `govulncheck` — hecho 16-dic (go1.26.12; 0 llamadas).
- [ ] Decisión futura: refresh token en cookie `httpOnly` y CSP con nonces.

## Cómo re-escanear

```bash
# Backend
cd ../CoffeeProyect && $(go env GOPATH)/bin/govulncheck ./...
# Web (solo runtime)
cd ../CoffeeProyect-web && npm audit --omit=dev
# Headers en producción
curl -sI https://beardtisan.com/ | grep -iE "strict-transport|x-frame|x-content-type|referrer-policy"
```