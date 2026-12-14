---
name: expose-public
description: Exponer CoffeeProyect-web a internet público. Ejecutado el 2026-12-14: Cloudflare Tunnel nombrado + dominio beardtisan.com (Camino B). Usar cuando el usuario pida "exponer la app", "acceso público", "dominio", "operar el tunnel". La skill conserva la comparación histórica y la referencia de reconstrucción.
---

# Exponer la app a internet — ejecutado (Cloudflare Tunnel + dominio)

Estado (2026-12-14): la app es pública en `https://beardtisan.com` vía tunnel
nombrado de Cloudflare (unidad de usuario `coffee-tunnel` en wake-agent),
y privada por Tailscale (`http://100.88.121.28`). La decisión fue del dueño:
dominio `.com` en Cloudflare Registrar (~$11/año) + tunnel nombrado (Camino B).

## Comparativa rápida

| | Cloudflare Tunnel | ngrok |
|---|---|---|
| Costo | Gratis (plan Free) + dominio ~$11/año (Cloudflare Registrar, a costo) | Gratis con URL aleatoria; dominio propio en plan pago (~$8–20/mes) o subdominio gratis limitado |
| Puerto abierto | **Ninguno** — conexión saliente desde wake-agent | Ninguno (también saliente) |
| HTTPS | Automático (gestiona Cloudflare) | Automático |
| Dominio propio | Sí, con DNS en Cloudflare | Subdominio ngrok gratis; propio requiere plan pago |
| Estabilidad para producir | Mejor (tunnel permanente + dominio fijo) | La URL gratis rota; para producir conviene plan pago |
| Dependencias en wake-agent | `cloudflared` (paquete `cloudflared` de pacman) | binario ngrok descargado |
| Riesgo | El túnel queda montado permanentemente en la máquina | igual, y además la URL gratis cambia |

**Recomendación actual**: Cloudflare Tunnel con dominio propio (~$11/año total).
ngrok queda como opción de prueba rápida (URL temporal sin cuenta).

## Requisitos previos (cualquiera de los dos)

- Dominio comprado (para Cloudflare permanente): registrar en Cloudflare
  Registrar y dejar el DNS ahí. El plan Free alcanza.
- **Decisión de marca para el dominio** (el nombre ya es Beardtisan —
  verificar disponibilidad del dominio antes de comprar).
- Confirmar con el dueño qué se expone: solo el sitio público, o también
  `/admin` (hoy `/admin` depende del secret `ADMIN_API_KEY`; exponerlo
  público implica que la fuerza bruta sea viable — considerar restringir
  `/admin` por IP o añadir rate limiting en Caddy antes de abrir).

## Camino A — prueba rápida sin cuenta (ngrok-style, desechable)

```bash
# en wake-agent:
cloudflared tunnel --url http://localhost
# → imprime https://<aleatorio>.trycloudflare.com — probar y Ctrl+C
```

Sirve para validar que el stack responde desde internet. La URL rota en cada
arranque; no sirve como acceso permanente.

## Camino B — Cloudflare Tunnel permanente (EJECUTADO 2026-12-14)

Detalle operativo completo en `DEPLOY.md`, sección "Acceso público:
Cloudflare Tunnel (ejecutado 2026-12-14)". Lo ejecutado:

- Binario userland `~/.local/bin/cloudflared` (no hay sudo en wake-agent)
- `cloudflared tunnel login` → cert en `~/.cloudflared/cert.pem`
- Tunnel `beardtisan` (id `c9340009-88b1-44a2-aa27-e1cfed3b0c90`)
- `cloudflared tunnel route dns beardtisan beardtisan.com` + `www` —
  requirió borrar 4 CNAME obsoletos del dashboard primero (`route dns` no
  edita registros existentes, error 1003)
- `~/.cloudflared/config.yml`: ingress `beardtisan.com`
  `beardtisan.com` + `www.beardtisan.com` → `http://localhost:80`, catch-all 404
- Unidad de usuario `~/.config/systemd/user/coffee-tunnel.service` →
  `cloudflared tunnel run beardtisan`, `Restart=on-failure`
- Pitfalls: propagación del registro .com ~2-3 h tras el registro; borrar el
  tunnel NO borra sus CNAME; `enable --now` no reinicia una unidad ya activa
  (usar `systemctl --user restart`); el quick tunnel viejo compartía el nombre
  de unidad `coffee-tunnel`.

## Después de exponer

- [x] `NEXT_PUBLIC_SITE_URL=https://beardtisan.com` actualizado en el `.env`
  de wake-agent y redeployado (build `v1.4.0`) — afecta metadata/OG y
  enlaces absolutos.
- **No descomentar `PUBLIC_BASE_URL`** sin decisión explícita
  (decisión vigente: frontend sigue en HTTP simple por ahora).
- [x] Verificado (2026-12-14 22:35 UTC): `https://beardtisan.com`
  `https://beardtisan.com` → 200 con cert válido y `/api/health` responde
  vía el mismo dominio.
- [x] Dominio documentado en `README.md`, `DEPLOY.md` y esta skill.