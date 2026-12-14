# CoffeeProyect-web

Frontend de [CoffeeProyect](https://github.com/bfprietoc/CoffeeProyect) — tienda de café.

## Estado

**En producción (2026-12-14):** web `v1.5.0` + backend `v1.4.0` en `main`,
desplegados en wake-agent. Público en **`https://beardtisan.com`** (Cloudflare
Tunnel nombrado, unidad `coffee-tunnel`) + acceso privado por Tailscale
(`http://100.88.121.28`). Marca: **Beardtisan**.

**Rediseño visual mural ✅** — identidad zine×lab basada en la demo 32 del
showroom (`public/landings/`): paleta paper/ink + acentos zine en hex
exactos, fuentes Anton/Karla/Caveat/Space Mono vía `next/font`, primitives
(`Sticker`, `Tape`, `DoodleLink`, `Marquee`, `BeanField`, `RoastCurve`),
curva de tueste scrollytelling en el hero. Detalle:
[MURAL_DESIGN_PLAN.md](./MURAL_DESIGN_PLAN.md).

**Pagos:** dos canales en checkout gated por env — **Wompi** (sandbox
`pub_test_…` activo en producción; producción real pendiente de KYC) y
**WhatsApp manual** (número configurado, mensaje prellenado, sin recargo).
El canal wompi suma el **recargo de pasarela** (gross-up de la comisión de
Wompi, calculado server-side y guardado en la orden; desglose
subtotal + recargo + total en checkout, orden y admin). Botones admin
«Marcar pagada» / «Cancelar pedido» activos; sweeper con TTL por canal
(wompi 120 min / manual 24 h). Plan:
[PRODUCTION_PLAN.md](./PRODUCTION_PLAN.md) (Fase 5).

**Backups:** `pg_dump` diario (timer 04:00, retención 7 días) en wake-agent,
restore probado; copia off-machine pendiente de decisión.

**Pendiente del dueño:** credenciales de Wompi producción — está en
[SETUP_GUIDE.md](./SETUP_GUIDE.md). Login con Google ✅ publicado y probado en
producción (2026-12-14, dos cuentas). Para probar en sandbox ver
[MANUAL_GUIDE.md §4](./MANUAL_GUIDE.md).

**¿Querés activar login con Google y pagos Wompi?** →
[SETUP_GUIDE.md](./SETUP_GUIDE.md) (guía operativa unificada: checklist de
credenciales, variables, pruebas y usuarios de prueba).

Plan completo de features y fases: [FRONTEND_PLAN.md](./FRONTEND_PLAN.md).

> 📖 **Guía manual completa (levantar todo a mano, endpoints, túneles):**
> [MANUAL_GUIDE.md](./MANUAL_GUIDE.md)

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- TanStack Query (server state) / Zustand (client state)
- Vitest + Testing Library (200 tests), Playwright E2E (19 tests)

## Desarrollo

```bash
cp .env.example .env.local   # variables locales (ver el archivo para cada uno)
npm install
npm run dev                  # :3000 (o :3001/:3002 si ya hay instancias)
```

| Comando | Qué hace |
|---|---|
| `npm run lint` | ESLint |
| `npm run typecheck` | tsc --noEmit |
| `npm test` | Vitest (unitarios + integración de store) |
| `npm run build` | next build (producción) |
| `npm run e2e` | Playwright (requiere API + web corriendo) |

Variables de entorno: `.env.example` (Google: `NEXT_PUBLIC_GOOGLE_CLIENT_ID`;
pagos: `NEXT_PUBLIC_PAYMENTS_ENABLED`). Las keys públicas (`NEXT_PUBLIC_*`)
se inlinan en build time; las servidoras (backend, vía `.env`) nunca van al
front.

## Despliegue

Docker + Caddy (reverse proxy) + Tailscale serve — ver
[DEPLOY.md](./DEPLOY.md). Release actual desplegado: `v1.5.0` (wake-agent,
`https://beardtisan.com` + Tailscale).
