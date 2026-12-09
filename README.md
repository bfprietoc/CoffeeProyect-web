# CoffeeProyect-web

Frontend de [CoffeeProyect](https://github.com/bfprietoc/CoffeeProyect) — tienda de café.

## Estado

**Rediseño visual mural ✅** (rama `feat/mural-fase-0`) — identidad
zine×lab basada en la demo 32 del showroom (`public/landings/`): paleta
paper/ink + acentos zine en hex exactos, fuentes Anton/Karla/Caveat/
Space Mono vía `next/font`, primitives (`Sticker`, `Tape`, `DoodleLink`,
`Marquee`, `BeanField`, `RoastCurve`), curva de tueste scrollytelling en
el hero con captura de rueda, y granos de fondo que se tuestean con la
curva. Detalle y fases: [MURAL_DESIGN_PLAN.md](./MURAL_DESIGN_PLAN.md).
Release pendiente: **v1.3.0** (breaking visual).

**Release `v1.2.5` en `main`** (2026-12-03) — `develop` = `main` en ambos repos.
**Login con Google ✅** (verificado en vivo + cableado en producción wake-agent).
**Flujo de pago manual ✅** — los pagos se confirman a mano vía Rappi Link PSE:
botones «Marcar pagada» / «Cancelar pedido» en el panel admin, sweeper
auto-cancel de órdenes sin pagar > TTL (120 min, `ORDER_HOLD_MINUTES`) y stock
restaurado. Wompi queda integrado y apagado (flag `NEXT_PUBLIC_PAYMENTS_ENABLED=false`).

**Estado de pagos:** botón de pago oculto en producción — flujo manual vía Rappi.
Para reactivar Wompi ver [SETUP_GUIDE.md](./SETUP_GUIDE.md) (checklist B7 + estado).

**Pendiente del dueño:** activar el pago con credenciales de producción —
está en [SETUP_GUIDE.md](./SETUP_GUIDE.md). Para probar en sandbox ver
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
- Vitest + Testing Library (193 tests), Playwright E2E (19 tests)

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
[DEPLOY.md](./DEPLOY.md). Release actual desplegado: `v1.1.0` (wake-agent,
`https://wake-agent.taile51409.ts.net`).
