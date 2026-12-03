# Plan: Flujo de pago manual (sin pasarela) + operaciones admin

> **Fecha:** 2026-11-27
> **Estado:** PLAN — pendiente de aprobación del dueño (nada implementado aún)
> **Objetivo:** eliminar la pasarela de pagos (Wompi) del camino real de pago y reemplazarla por
> confirmación manual de pago vía **Rappi Link PSE** — el dueño genera el link por WhatsApp
> y confirma el pago desde el panel admin. Mientras tanto:
> - El stock se **retiene** al crear la orden (ya lo hace hoy)
> - Si la orden no se paga tras un **TTL**, se cancela automáticamente y el stock vuelve
> - El admin tiene las herramientas para **marcar pagada** o **cancelar** a mano
>
> **Principio rector:** el cliente nunca puede ver botones de pago ni estados de pago falsos.
> El pago sucede fuera de la app; la app lo registra manualmente.

---

## 0. Contexto verificado en el código (2026-11-27)

### Backend (`../CoffeeProyect`)

| Dato | Estado |
|---|---|
| `POST /orders` | `requireAuth` (Google login) — **cualquier usuario registrado puede crear órdenes** |
| Stock al crear | **Se descuenta atómicamente** (Postgres: `UPDATE coffees SET stock_bags = stock_bags - $1` dentro de la transacción) |
| Stock al cancelar | **Se restaura** (`Cancel` Postgres: mismo patrón, `+ $1`) — **solo el cliente** puede cancelar |
| Estado de pago | `payment_status`: `pending` → `paid` / `failed`; `paid_at` con timestamp |
| Cancelación | Solo `confirmed`/`processing` (`IsCancellable`) — cliente vía `POST /orders/{id}/cancel` |
| Panel admin | `GET /admin/orders` + `PATCH /admin/orders/{id}/status` — **no existe cancelar ni marcar pagada** |
| Regla de negocio | `processing` requiere `payment_status = paid` (`order_service.go`) — sin Wompi, **ninguna orden puede avanzar** |
| Webhook Wompi | Único camino que pone `payment_status = paid` — sin él, el flujo manual queda bloqueado |
| Payments en runtime | `PaymentEnabled()` requiere 3 credenciales — `false` si faltan → la ruta `/orders/{id}/payment` da 503 y el front oculta el botón |

### Frontend (`CoffeeProyect-web`)

| Dato | Estado |
|---|---|
| Botón «Pagar» (Wompi) | `src/components/orders/payment-section.tsx` — visible solo si `NEXT_PUBLIC_PAYMENTS_ENABLED=true` (CI/E2E lo dejan oculto) |
| Panel admin | `/admin` → `orders-tab.tsx` + `admin-order-row.tsx` — estado, tracking, guardar; **sin cancelar / marcar pagada** |
| `.env` prod (wake-agent) | tiene `NEXT_PUBLIC_PAYMENTS_ENABLED=true` — **hay que quitarlo/ponerlo `false`** |

### Brechas (el agujero que cerramos)

| # | Brecha | Impacto |
|---|---|---|
| 1 | Sin auto-cancel por TTL | Orden no pagada retiene stock **para siempre** (no hay sweeper) |
| 2 | Sin admin cancel | El admin **no puede** liberar stock de una orden abandonada |
| 3 | Sin admin mark-paid | Sin pago automático, las órdenes **no pueden avanzar a `processing`** ni marcarse pagadas |
| 4 | Env var `NEXT_PUBLIC_PAYMENTS_ENABLED=true` en prod | Botón «Pagar» visible para el cliente aunque el pago sea manual |
| 5 | In-memory `Cancel` no restaura stock | Dev/E2E desvían del comportamiento de producción (solo memory store) — bug menor |

---

## 1. Alcance

**En alcance (este plan):**

- Backend: `POST /admin/orders/{id}/mark-paid` + `POST /admin/orders/{id}/cancel` + sweeper + fix in-memory
- Frontend: botones admin «Marcar pagada» / «Cancelar» + queries/endpoints/tests
- Ops (wake-agent, sin deploy de código): quitar `NEXT_PUBLIC_PAYMENTS_ENABLED`
- 3 releases (backend v1.2.3 + v1.2.4, web v1.2.5) + deploy verificado

**Fuera de alcance (explícito):**

- **No se elimina el código Wompi** — queda funcional apagado (flag + `false`) por si se reactiva
- **No se modifica el flujo de cliente** (crear pedido → WhatsApp a mano → link PSE → confirmar)
- **No se agrega notificación de WhatsApp automática** — el dueño lo hace a mano
- **No se agrega frontend de "confirmación de pago manual"** en la cuenta del cliente — el pago lo confirma el admin
- **No se añade reembolso automático** — si el admin cancela una orden pagada, la reversa es manual (Rappi)

---

## 2. Diseño

### 2.1 Backend

#### B1 — `POST /admin/orders/{id}/mark-paid`

```
route:    requireAdmin(PATCH)  /admin/orders/{id}/mark-paid
handler:  AdminHandler.MarkPaid   (internal/handler/admin_handler.go)
service:  OrderService.MarkPaid(orderID) (domain.Order, error)
store:    reuse orderStore.UpdatePayment(id, PaymentPatch{Status:'paid', SetStatus:true, PaidAt: now, SetPaidAt:true, Provider: "manual"})
```

Reglas:
- 404 si la orden no existe
- 409 `ALREADY_PAID` si `payment_status == paid` (idempotente → conflicto explícito, igual que el webhook)
- 409 `ORDER_CANCELLED` si `status == cancelled` (una orden cancelada no puede marcarse pagada)
- 200 con la orden actualizada (`payment_status: "paid"`, `paid_at`, `payment_provider: "manual"`)
- **No cambia el estado** (`status`) — el admin lo avanza después con el endpoint existente

#### B2 — `POST /admin/orders/{id}/cancel`

```
route:    requireAdmin(POST)  /admin/orders/{id}/cancel
handler:  AdminHandler.CancelOrder
service:  OrderService.CancelAdmin(orderID)  (no requiere userID — admin)
store:    CancelAnyone(orderID)  (nuevo — mismo patrón de Cancel, sin filtro user_id)
```

Reglas:
- 404 si no existe
- 409 `NOT_CANCELLABLE` si el estado no lo permite (shipped/delivered/cancelled)
- **Restaura stock** atómicamente (Postgres: `UPDATE coffees SET stock_bags = stock_bags + $1`)
- 200 con la orden actualizada
- Si la orden está pagada: la cancela igual — **la reversa del pago es manual** (Rappi); el admin lo decide
- No invalida la caché del catálogo (admin lo normaliza — ver B2.2)

#### B2.2 — Fix in-memory `Cancel` que no restaura stock

`internal/store/memory/order_store.go` — dentro de `Cancel`, restaurar stock (mismo patrón que Postgres). Es un bug menor de dev/E2E que hoy hace que los tests memory diverjan de producción.

#### B3 — Sweeper (auto-cancel de órdenes sin pagar)

```
proceso:  goroutine iniciada en main.go (tras el arranque del servidor)
intervalo: cada 5 minutos (constante)
regla:    cancela órdenes con status='confirmed' + payment_status='pending'
          + created_at < now - ORDER_HOLD_MINUTES
ttL:      default 120 min (env ORDER_HOLD_MINUTES)
restore:  misma transacción/lógica que el cancel manual (stock vuelve)
```

No cancela órdenes `processing`+ (ya en preparación — decisión del dueño, el TTL no las toca).

Store nuevo:

```go
// ListUnpaidOlderThan returns confirmed, pending-payment orders older than cutoff.
ListUnpaidOlderThan(cutoff time.Time) ([]domain.Order, error)
```

- Implementación memory y Postgres (`SELECT ... WHERE status='confirmed' AND payment_status='pending' AND created_at < $1`)
- Sweeper: para cada orden, `OrderService.CancelAdmin(id)` (best-effort; log + continue si falla)

#### Archivos tocados (backend)

| Archivo | Cambio |
|---|---|
| `internal/store/order_store.go` | Interface: `CancelAnyone` + `ListUnpaidOlderThan` |
| `internal/store/memory/order_store.go` | `CancelAnyone` + `ListUnpaidOlderThan` + fix restore en `Cancel` |
| `internal/store/postgres/order_store.go` | `CancelAnyone` (misma transacción, sin `AND user_id`) + `ListUnpaidOlderThan` |
| `internal/service/order_service.go` | `CancelAdmin(orderID)` + `MarkPaid(orderID)` |
| `internal/handler/admin_handler.go` | `MarkPaid` + `CancelOrder` (2 handlers nuevos) |
| `routes/routes.go` | 2 rutas nuevas (admin, requireAdmin) |
| `internal/service/sweeper.go` | **Nuevo** — goroutine + config |
| `main.go` | Cableado del sweeper (env `ORDER_HOLD_MINUTES`) |
| Tests | Unitarios memory + integración Postgres (patrones existentes) |

---

### 2.2 Frontend

#### F1 — Botones admin en `/admin` (orders tab)

**Archivos:** `src/lib/api/endpoints.ts`, `src/lib/query/admin.ts`, `src/components/admin/admin-order-row.tsx`, tests nuevos.

- `adminMarkPaidOrder(apiKey, id)` → `POST /admin/orders/{id}/mark-paid` (sin body)
- `adminCancelOrder(apiKey, id)` → `POST /admin/orders/{id}/cancel` (sin body)
- `useAdminMarkPaid()` y `useAdminCancelOrder()` — invalidan `["admin", "orders"]`
- Fila: **«Marcar pagada»** — visible solo si `payment_status === "pending"`; deshabilitado mientras procesa; tras éxito, feedback «Marcada como pagada ✓»
- Fila: **«Cancelar»** — visible solo si `status` es `confirmed` o `processing`; variante destructiva; tras éxito feedback «Cancelada ✓»
- Errores: mensaje en la fila (ej. «La orden ya está pagada», «No se puede cancelar esta orden»)
- Orden del flujo en la fila: primero Marcar pagada → después Guardar estado
- El botón «Cancelar» cancela **incluso pagadas** (la reversa de Rappi es manual — el admin lo sabe)
- Sin cambio en el flujo del cliente

#### F2 — OPS (wake-agent, sin código)

- En `/home/bfprietoc/coffee/CoffeeProyect-web/.env` (prod, gitignored): quitar o poner `NEXT_PUBLIC_PAYMENTS_ENABLED=false`
- `docker compose restart web` (o `up -d`) — sin rebuild
- Verificar: la sección de pago no aparece en `/orders/{id}`

---

## 3. Releases y despliegue

### Validación de develop (hoy, 2026-11-27)

- ✅ Backend `develop` = `main` (origin) — sin PRs pendientes — **verificado**
- ✅ Web `develop` = `main` (origin) — sin PRs pendientes — **verificado**

### Release R1 — Admin ops (backend + frontend)

| Paso | Acción |
|---|---|
| 1 | Backend `feat/admin-order-ops` off `develop` (B1 + B2 + B4) |
| 2 | PR (CI calidad + E2E verde) → merge develop |
| 3 | Release backend: PR develop→main (rebase) → tag **v1.2.3** → push → deploy backend (`cd ../CoffeeProyect && ./deploy.sh`? — ver nota) |
| 4 | Web `feat/admin-order-ops` off `develop` (F1) — depende del paso 3 |
| 5 | PR (CI verde) → release web: PR develop→main (rebase) → tag **v1.2.5** → push |
| 6 | Ops: `NEXT_PUBLIC_PAYMENTS_ENABLED` quitado/false en prod + `docker compose restart web` |
| 7 | Verificación en wake-agent: orden real → admin mark-paid (badge cambia) + cancel (stock vuelve) |

> Nota: `deploy.sh` vive en el repo web y hace pull + backup + build de **ambos** repos. Deploy de backend = `./deploy.sh` (desde el repo web) o comandos de `docker compose` desde `../CoffeeProyect` según el patrón actual.

### Release R2 — Sweeper (backend)

| Paso | Acción |
|---|---|
| 1 | Backend `feat/order-hold-sweeper` off `develop` (B3, **tras R1**) |
| 2 | PR (CI verde) → release backend: PR develop→main (rebase) → tag **v1.2.4** → push → deploy backend |
| 3 | Verificación: logs del proceso (`journalctl`/`docker logs`) muestran el barrido; orden de prueba con TTL bajo (env `ORDER_HOLD_MINUTES=1` temporal solo si el dueño lo autoriza) se cancela solo |

---

## 4. Checklist de ejecución (marcar al completar)

### Backend
- [ ] Rama `feat/admin-order-ops` desde `develop`
- [ ] Store: `CancelAnyone` + `ListUnpaidOlderThan` (memory + postgres)
- [ ] Service: `MarkPaid` + `CancelAdmin`
- [ ] Handlers: `MarkPaid` + `CancelOrder` + rutas
- [ ] Fix in-memory `Cancel` (restaurar stock)
- [ ] Tests unitarios/integración (mark-paid 200/404/409; cancel 200/404/409; memory fix)
- [ ] CI verde → merge develop → release v1.2.3 (PR develop→main, rebase, tag, push)
- [ ] Rama `feat/order-hold-sweeper` desde `develop` (después de R1)
- [ ] Sweeper goroutine + env `ORDER_HOLD_MINUTES` (default 120) + intervalo 5 min
- [ ] Test del sweeper (fake store, expiración simulada → cancel + restore + log)
- [ ] CI verde → merge develop → release v1.2.4 (PR, rebase, tag, push)

### Frontend
- [ ] Rama `feat/admin-order-ops` desde `develop` (después de R1 backend)
- [ ] endpoints: `adminMarkPaidOrder`, `adminCancelOrder`
- [ ] queries: `useAdminMarkPaid`, `useAdminCancelOrder`
- [ ] `admin-order-row.tsx`: botones + feedback + errores
- [ ] Tests de componente (visibilidad por estado, mutations, errores)
- [ ] CI verde → merge develop → release v1.2.5 (PR, rebase, tag, push)

### Ops (wake-agent)
- [ ] Quitar/poner `NEXT_PUBLIC_PAYMENTS_ENABLED=false` en `.env` de prod
- [ ] `docker compose restart web`
- [ ] Verificar: sección de pago oculta en `/orders/{id}`
- [ ] Verificar mark-paid con una orden real del panel admin
- [ ] Verificar cancel restaura stock (ver `stock_bags` antes/después)

### Documentación
- [ ] Actualizar `FEATURES_PLAN.md` / `AUTH_PAYMENTS_PLAN.md` → nuevo plan manual
- [ ] Actualizar `DEPLOY.md` (variables nuevas + flujo manual)
- [ ] Actualizar `README.md` (v1.2.3/v1.2.4/v1.2.5)

---

## 5. Preguntas abiertas (del dueño)

1. **TTL default:** 120 min (2 h) — ¿OK? (sube/baja en `ORDER_HOLD_MINUTES`)
2. **¿Sweeper también cancela pedidos `processing`?** — hoy NO (solo `confirmed`). ¿OK?
3. **¿Cancelar órdenes pagadas desde el admin?** — permitido (reversa manual). ¿OK?
4. **¿Notificación al cliente?** — hoy NO (dueño manda el link por WhatsApp a mano). ¿OK?
5. **¿`payment_provider = "manual"`?** — se registra para trazabilidad. ¿OK?

---

## 6. Riesgos conocidos

| Riesgo | Mitigación |
|---|---|
| Stock retenido por una orden abandonada | Sweeper (TTL 120 min) + admin cancel |
| Admin cancela una orden pagada sin revertir Rappi | El admin lo sabe; la reversa es manual (Rappi) |
| Sweeper cancela órdenes legítimas en `processing` | Solo cancela `confirmed` — la preparación nunca se toca |
| TTL demasiado corto cancela órdenes en curso del flujo manual | Default 120 min (generoso); el dueño ajusta |
| In-memory diverja de producción | Fix de B4 + tests de integración con Postgres |
| Doble cancel (cliente + sweeper) | `CancelAnyone` es idempotente (estado cancelado → 409) |
