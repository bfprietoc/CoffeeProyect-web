---
name: expose-public
description: Exponer CoffeeProyect-web a internet público (Cloudflare Tunnel o ngrok) cuando el dueño decida el proveedor. Usar cuando el usuario pida "exponer la app", "acceso público", "dominio", "subir la página a internet". La decisión de proveedor está PENDIENTE — esta skill documenta ambos caminos y la comparación.
---

# Exponer la app a internet — decisión pendiente

Estado: la app solo es accesible por Tailscale (`http://100.88.121.28`).
Para internet público hay dos candidatos. **No desplegar nada de esto sin
decisión explícita del dueño** (precio, dominio, cuenta).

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
- **Decisión de marca para el dominio** (el nombre ya es Beardtissan —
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

## Camino B — Cloudflare Tunnel permanente (recomendado)

Detalle completo en `DEPLOY.md` sección "Acceso público (pendiente):
Cloudflare Tunnel". Resumen:

```bash
# instalar (pacman, no el script oficial):
sudo pacman -S cloudflared

cloudflared tunnel login            # URL → abrir en laptop, pegar código
cloudflared tunnel create coffee    # → ~/.cloudflared/<TUNNEL_ID>.json
cloudflared tunnel route dns coffee tudominio.com
```

Config `/etc/cloudflared/config.yml` (o `~/.cloudflared/`):

```yaml
tunnel: <TUNNEL_ID>
credentials-file: /home/bfprietoc/.cloudflared/<TUNNEL_ID>.json
ingress:
  - hostname: tudominio.com
    service: http://localhost:80     # mismo Caddy que el acceso Tailscale
  - service: http_status:404
```

Servicio systemd de usuario (siguiendo el patrón de `coffee-api.service`):

```ini
[Service]
ExecStart=/usr/bin/cloudflared tunnel run coffee
Restart=always
```

## Después de exponer

- Actualizar `NEXT_PUBLIC_SITE_URL` en `~/coffee/CoffeeProyect-web/.env`
  al dominio público y redeplegar (skill `deploy`) — afecta metadata/OG y
  enlaces absolutos.
- **No descomentar `PUBLIC_BASE_URL`** sin decisión explícita
  (decisión vigente: frontend sigue en HTTP simple por ahora).
- Verificar: `curl -I https://tudominio.com` → 200, certificado válido,
  y que `/api/health` responde vía el mismo dominio.
- Documentar el dominio elegido en `README.md` y `DEPLOY.md`.