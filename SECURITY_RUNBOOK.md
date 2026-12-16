# Runbook de seguridad — operaciones diferidas

> Operaciones de seguridad que **no se ejecutan todavía** por decisión del
> dueño (16-dic-2026), pero que deben quedar listas para ejecutar cuando el
> resto del lanzamiento esté terminado. Cada sección es autocontenida:
> comandos exactos, verificación y rollback.

---

## 1. Rotar `ADMIN_API_KEY` (diferida — no ejecutada)

**Por qué**: la llave se pegó en texto plano en el chat una vez → se considera
expuesta. Con ella se puede abrir `/admin/*` (marcar pedidos como pagados,
cambiar catálogo, ver pedidos).

**Estado**: ⏳ pendiente por decisión del dueño. Ejecutar cuando el resto del
lanzamiento esté cerrado.

**Impacto**: solo el contenedor `api` lee la llave (el web no la usa). Se
recrea el contenedor → ~3-5 s de 502 en `/api` mientras revive.

### Pasos (todo desde `ssh bfprietoc@wake-agent`)

| # | Paso | Comando / verificación |
|---|---|---|
| 0 | Backup del env | `cd ~/coffee/CoffeeProyect-web && cp .env .env.bak-pre-keyrot && ls -l .env.bak-pre-keyrot` (debe ser `-rw-------`) |
| 1 | Generar y escribir la llave nueva **sin imprimirla** | `NEW=$(openssl rand -hex 32); sed -i "s\|^ADMIN_API_KEY=.*\|ADMIN_API_KEY=$NEW\|" .env; echo "len=${#NEW}"` → debe decir `len=64` |
| 2 | Permisos | `chmod 600 .env && ls -l .env` → `-rw-------` |
| 3 | Recrear el api | `docker compose -f docker-compose.prod.yml up -d api && sleep 3 && curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/health` → `200` |
| 4 | Verificar llaves | `OLD=$(grep '^ADMIN_API_KEY=' .env.bak-pre-keyrot \| cut -d= -f2); NEWK=$(grep '^ADMIN_API_KEY=' .env \| cut -d= -f2); curl -s -o /dev/null -w 'old=%{http_code} ' -H "X-Api-Key: $OLD" http://localhost:8080/admin/coffees; curl -s -o /dev/null -w 'new=%{http_code}\n' -H "X-Api-Key: $NEWK" http://localhost:8080/admin/coffees` → `old=401 new=200` |
| 5 | Smoke público | `curl -s -o /dev/null -w '%{http_code}\n' https://beardtisan.com/` (y `/coffees`, `/checkout`) → `200` |
| 6 | Borrar el backup con la llave vieja | `shred -u .env.bak-pre-keyrot 2>/dev/null \|\| rm -f .env.bak-pre-keyrot` |
| 7 | Marcar hecho | Actualizar `SECURITY_AUDIT.md` (tabla #16) y `PRODUCTION_PLAN.md`; PR docs |

### Rollback (si algo falla en los pasos 3-5)

```bash
cd ~/coffee/CoffeeProyect-web
cp .env.bak-pre-keyrot .env && chmod 600 .env
docker compose -f docker-compose.prod.yml up -d api
```

Vuelve la llave anterior en segundos. (El backup solo se borra en el paso 6,
después de verificar.)

### Fuera de alcance

- **Llaves de Wompi** (`WOMPI_*`): se rotan en el panel de Wompi, no por
  script. Orden correcto: crear la nueva en el panel → actualizar `.env` →
  `docker compose up -d api` → registrar el webhook con la nueva si aplica →
  invalidar la vieja en el panel. Nunca al revés, o el webhook muere.
- Cualquier otro secreto: no están expuestos.

---

## 2. Copia off-machine de backups (diferida — decide destino)

Estado: backups diarios locales en `~/coffee/CoffeeProyect-web/backups/`
(permisos 700/600, restore probado). Falta la copia fuera de la máquina.

Destinos candidatos (decidir uno):

| Opción | Costo | Notas |
|---|---|---|
| Cloudflare R2 | 10 GB gratis | `rclone` + bucket; ideal si el resto ya usa Cloudflare |
| Backblaze B2 | ~$0.005/GB/mes | barato, sin límite de egress con Cloudflare |
| rsync a laptop | $0 | manual o cron en la laptop; depende de que la laptop exista |

Al elegir: agregar al timer `coffee-backup.timer` un paso `rclone copy`
(post-dump) + verificación semanal de restauración desde la copia remota.