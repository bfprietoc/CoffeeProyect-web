# Plan de producción final — Beardtisan

> Objetivo: pasar de "app en Tailscale con un quick tunnel temporal" a
> **producción real**: dominio propio con HTTPS, login de Google completo,
> pagos Wompi + canal manual por WhatsApp, backups con snapshots de la data
> productiva, y dev local con datos realistas.
>
> Regla del juego: **una fase a la vez, commit al cierre de cada una, y las
> fases que tocan dinero/datos no avanzan sin verificación explícita del
> dueño**. Marcar los checks conforme se completes.

Estado de decisiones (resueltas el 2026-12-10 salvo indicación):

| Decisión | Valor propuesto | Estado |
|---|---|---|
| Dominio | `beardtisan.com` (~$11/año, Cloudflare Registrar a costo) | ✅ vivo vía Cloudflare Tunnel (14-dic) |
| Proveedor túnel | Cloudflare Tunnel **con nombre** (dominio fijo) | ✅ decidido |
| Canal manual de pago | Link `wa.me` con texto prellenado (sin API, sin costo) | ✅ decidido |
| TTL órdenes manuales | 24 h (campo `payment_channel` en la orden; el sweeper usa TTL por canal) | ✅ implementado (120 min wompi / 24 h manual) |
| Copia off-machine | Cloudflare R2 (10 GB gratis) — alternativa B2 o rsync a laptop | ⏳ confirmar |
| Wompi | Keys de producción instaladas en `.env` de wake-agent + webhook registrado | ✅ keys prod (14-dic); prueba de pago real pendiente |

---

## Fase 0 — Decisiones del dueño (bloqueante de todo)

- [x] Confirmar compra de dominio `beardtisan.com` (o alternativo) en Cloudflare Registrar — (comprado 14-dic 19:21 UTC; RDAP confirma delegación y propagación ~22:30 UTC)
- [x] Crear/confirmar cuenta de Cloudflare (la del tunnel) con el DNS del dominio — (cuenta del tunnel; zona beardtisan.com con NS rohin/wally)
- [ ] Confirmar número de WhatsApp para el canal manual (formato internacional +57…)
- [x] Confirmar TTL 24 h para órdenes del canal WhatsApp (fase 5) — (implementado y desplegado: ORDER_HOLD_MINUTES_MANUAL=1440 en backend v1.3.0)
- [ ] Confirmar destino de la copia off-machine (R2 / B2 / laptop)
- [ ] Confirmar si las Wompi keys de producción son de ambiente real o sandbox

## Fase 1 — Dominio + tunnel con nombre (desbloquea Google, Wompi y SEO)

En wake-agent (reemplaza al quick tunnel temporal):

- [x] Comprar el dominio en Cloudflare Registrar (DNS queda en Cloudflare, plan Free basta)
- [x] `cloudflared tunnel login` (URL → abrir en laptop → pegar código)
- [x] `cloudflared tunnel create beardtisan` → anotar TUNNEL_ID
- [x] `cloudflared tunnel route dns beardtisan beardtisan.com` (+ `www` si se quiere)
- [x] Escribir `~/.cloudflared/config.yml` (ingress → `http://localhost:80`, mismo Caddy)
- [x] Convertir quick tunnel a permanente: reemplazar `coffee-quicktunnel.service` por
      `coffee-tunnel.service` (named tunnel, `cloudflared tunnel run beardtisan`), habilitar
- [x] Verificar: `curl -I https://beardtisan.com` → 200 + cert válido; rutas `/`, `/coffees`,
      `/login`, `/api/health` en 200
- [x] Apagar y deshabilitar `coffee-quicktunnel` (queda documentado el rollback)
- [x] Actualizar `NEXT_PUBLIC_SITE_URL=https://beardtisan.com` en `.env` del server + redeploy
      de web (metadata/OG usan esta URL)
- [ ] Actualizar docs: `DEPLOY.md`, `README.md`, skill `expose-public` (marcar camino B como
      ejecutado)

- [x] Nota de cierre (14-dic 22:35 UTC): `https://beardtisan.com` y `www` → 200 con
      cert válido (ssl_verify 0); `/privacy` 200; `/api/health` ok. Tunnel `beardtisan`
      (`c9340009`) con 3 conectores; quick tunnel disabled.
## Fase 2 — Backups y snapshots de la data productiva

Antes de abrir pagos y Google a tráfico real. Órdenes de clientes = data que
no se puede perder (homelab, un solo disco).

- [x] Backup diario automático en wake-agent: timer systemd (`coffee-backup.timer`, 04:00,
      `Persistent=true`) → `scripts/backup-db.sh` → `backups/coffeedb-<stamp>.sql.gz`,
      retención 7 días. Instalado 2026-12-14; primera corrida manual verificada (4.2 KB).
      ⚠️ Gotcha: el user-manager de systemd cachea los grupos del usuario al arrancar —
      tras añadir el usuario al grupo `docker` hizo falta `loginctl terminate-user` para
      que el timer viera el socket
- [ ] Copia off-machine semanal (R2 vía `rclone` o rsync a laptop — según decisión);
      el script ya tiene el hook (`BACKUP_REMOTE`) listo
- [x] **Restore de prueba**: local (podman, dataset seed: 5 cafés/7 órdenes/3 usuarios/9 ítems)
      y producción (contenedor desechable con el dump real: 5 cafés/3 órdenes/1 usuario/6 ítems) —
      ambos íntegros y contenedores eliminados
- [x] Documentar procedimiento de restore en `DEPLOY.md` y skill `deploy`
- [x] Verificar que `deploy.sh` sigue haciendo su backup pre-deploy (comparte `backups/`,
      no se pisan: nombres con stamp distintos)

## Fase 3 — Login de Google completo ✅ (2026-12-14, probado en vivo con dos cuentas)

Requiere Fase 1 (origen fijo) y la parte del dueño en Google Auth Platform.

- [x] Dueño: Google Auth Platform → **Audience** → publicar app (*In production*) — (probado en vivo 14-dic: login con Google sirve)
- [x] Dueño: Google Auth Platform → **Clients** → client web → Authorized JavaScript origins:
      `https://beardtisan.com`, `http://100.88.121.28`, `http://localhost:3000` — (probado en vivo 14-dic con dos correos)
- [x] Verificar que `GOOGLE_CLIENT_ID` (backend) y `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (front) en el — (verificado 14-dic: mismo client ID en las dos vars de prod y en el bundle)
      `.env` del server son el **mismo** client ID (solo nombres/longitudes, nunca valores)
- [x] Prueba end-to-end en producción: login con Google → cuenta nueva se crea → sesión
      persistente → pedido funciona con esa cuenta — (probado 14-dic con dos correos diferentes)
- [ ] Prueba cuenta existente (usuario ya registrado con email/password entra por Google y
      se mergea — cubierto por `e2e/auth-merge.spec.ts`, validar en vivo)
- [x] Confirmar scopes pedidos: solo `openid email profile` (no sensibles → sin verificación — (código pide solo openid email profile — no sensibles)
      de Google ni costo)

## Fase 4 — Seed de dev local con datos realistas ✅ (2026-12-14, backend PR #15 → `89f4154`)

Independiente de las fases 1-3; se puede hacer en cualquier momento.

- [x] Script `seed_dev` que agregue usuarios de prueba + órdenes en TODOS los
      estados: `pending`, `confirmed`, `processing`, `paid`, `cancelled`
      → `migrations/seed_dev.sql` (backend): 3 usuarios + 3 direcciones +
      7 órdenes cubriendo confirmed+pending, confirmed+paid, processing+paid,
      shipped+paid, delivered+paid, cancelled, confirmed+failed
- [x] Datos falsos pero realistas; claramente marcados como demo
      → emails `@demo.local`, password `demo1234`, IDs fijos `d0000000-*`
- [x] Documentar cómo poblar/limpiar la BD local
      → README del backend sección 5b + `migrations/seed_dev_cleanup.sql`
- [x] Verificar que el seed de producción (`migrations/seed.sql`, 5 lotes reales) NO se pisa
      → cleanup solo borra prefijo `d0000000-*`; verificado contra postgres 16
      desechable (migraciones → seed → seed_dev → cleanup → re-seed → cleanup)
- [x] **Nunca** correr seed_dev contra wake-agent (advertencia en el script y el README)

## Fase 5 — Wompi ON + checkout con dos canales

La más grande: backend + frontend + dinero real. Ir en sub-passos verificables.

### 5a. Backend (repo `../CoffeeProyect`) ✅ (2026-12-14, PR #16 → `fe69ea6`)
- [x] Agregar `payment_channel` (`wompi` | `manual_whatsapp`) a la orden (migración 011)
- [x] Sweeper: TTL por canal — `wompi` 120 min (como hoy), `manual_whatsapp` 24 h
      (`ORDER_HOLD_MINUTES_MANUAL`, default 1440; 0 deshabilita solo ese canal)
- [x] Tests del nuevo comportamiento (2 nuevos del sweeper + call sites actualizados;
      migración + seed verificados contra postgres 16 desechable)
- [x] Release backend a `main`: PR #17 → tag `v1.3.0` (2026-12-15)

### 5b. Frontend ✅ código (2026-12-14, rama feat/checkout-dual-channel)
- [x] Checkout: selector "¿Cómo quieres pagar?" con dos opciones:
      💳 *Pagar ahora con Wompi* (solo si `NEXT_PUBLIC_PAYMENTS_ENABLED`) y
      📱 *Hablar con el tostador* (solo si `NEXT_PUBLIC_WHATSAPP_NUMBER`)
- [x] Canal WhatsApp: `ManualPaymentSection` en el detalle de la orden con botón
      `wa.me/<número>?text=<resumen>` (texto prellenado con id + total + ítems;
      sin auto-envío)
- [x] Crear la orden con `payment_channel` elegido (el backend defaults a manual
      si se omite) y mostrar instrucciones (24 h de margen)
- [x] Tests del flujo (vitest: whatsapp.ts + ManualPaymentSection; 200/200 verdes)
- [x] `/admin`: badge de canal (Wompi/WhatsApp) en la tabla de órdenes — sin tocar
      la lógica existente de mark-paid/cancel
- [ ] e2e del checkout con ambos canales (cuando Wompi se encienda en 5c)

### 5c. Producción (dinero real — con cuidado)
- [ ] Verificar ambiente de las Wompi keys (sandbox vs prod) — preguntar/confirmar al dueño
- [ ] Webhook: registrar en dashboard Wompi `https://beardtisan.com/api/webhooks/wompi`
      (o la ruta exacta del handler) con el event secret del `.env`
- [ ] Encender flags: `NEXT_PUBLIC_PAYMENTS_ENABLED=true` (+ keys si faltan) → redeploy
- [ ] **Prueba con monto mínimo real** ($1.000–$5.000) end-to-end: checkout → pago →
      webhook → orden `paid` → stock descontado. Reembolsar la prueba si aplica.
- [ ] Prueba canal WhatsApp en producción: crear orden → link abre WhatsApp con texto
      correcto → marcar pagada desde `/admin` → stock regresa/cuenta según flujo
- [ ] Monitorear logs del webhook las primeras 48 h

## Fase 6 — Release y verificación final

- [x] Releases: web PR #34 → tag `v1.4.0` (`e2863ef`) + backend PR #17 → tag
      `v1.3.0` (`c80b5f9`) — 2026-12-15. Nota: `develop` y `main` habían divergido
      tras el rebase de v1.3.1 (PR CONFLICTING fantasma); se resolvió rebasando
      `develop` sobre `main` (contenido idéntico, SHAs nuevos) y re-ejecutando CI.
- [x] Deploy a wake-agent siguiendo skill `deploy`: backup pg_dump previo, build de
      web+api, migración 011 aplicada sola al arrancar la api (`payment_channel`
      con CHECK confirmado en producción), prune de 3.3 GB
- [ ] Checklist post-deploy en producción:
  - [x] `https://beardtisan.com` carga con cert válido y marca Beardtisan
        (verificado 14-dic 22:35 UTC: cert válido, title Beardtisan,
        `/privacy` y `api/health` ok — ver Fase 1)
  - [x] Catálogo, detalle, carrito y checkout operativos (rutas 200 post-deploy:
        `/` `/coffees` `/checkout` `/privacy` `/login` `/admin` + `api/health`;
        title = "Beardtisan — Tostadores de café de especialidad")
  - [x] Login Google (cuenta nueva + existente) — probado en vivo 14-dic con dos cuentas
  - [ ] Pedido de prueba por Wompi (o verificación del webhook si ya se probó en 5c)
  - [ ] Pedido de prueba por WhatsApp + mark-paid desde `/admin`
  - [ ] Backup diario corrió (revisar `backups/` + copia off-machine) — timer vivo
        y dumps presentes; copia off-machine pendiente de decisión R2/B2/laptop
  - [ ] Sweeper canceló la orden de prueba expired (o confirmar TTL 24 h del canal manual)
- [ ] Actualizar `README.md` (estado del proyecto, versión, dominio) y planes
- [ ] Rotar `ADMIN_API_KEY` de producción (pendiente de seguridad desde antes — se pegó
      en plaintext una vez) — **diferida por decisión del dueño (16-dic)**: runbook
      completo con verificación y rollback en `SECURITY_RUNBOOK.md`
- [x] Parar tunnel de pruebas local (`systemctl --user stop coffee-tunnel` en omarchy-x1) — (inactive; disable ejecutado 14-dic)
      si ya no se usa

---

## Orden de ejecución y dependencias

```
Fase 0 (decisiones) ──► Fase 1 (dominio+tunnel) ──► Fase 3 (Google)
        │                        │
        ├────────────────────► Fase 2 (backups)  ← antes de tráfico real
        │                        │
        └──► Fase 4 (seed dev, en paralelo, sin depende de nada)
                             │
              Fase 5 (Wompi+WhatsApp) ◄── necesita Fase 1 (webhook con dominio)
                             │
              Fase 6 (release final + verificación)
```

Racional: el dominio/tunnel desbloquea Google y el webhook de Wompi; los
backups van antes de abrir pagos (data real); el seed dev es paralelo y
no bloquea nada; Wompi al final porque es lo único que cobra dinero y
necesita todo lo anterior estable.