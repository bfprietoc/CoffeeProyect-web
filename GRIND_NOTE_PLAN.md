# Plan — Nota de molienda en el pedido

> **Estado: ✅ implementado (2026-12-16)** — backend migración 013 + `grind_note`;
> frontend tarjeta «Preparación y molienda», recordatorio en home, muestra en orden
> y /admin, y en el mensaje de WhatsApp. Decisiones tomadas: recordatorio en **home**
> (bajo el hero) y **string compuesto único** (`grind_note`).

## Contexto

Los cafés se entregan **en bolsa de 250 g** y el tostador puede entregarlos
**en grano entero o molido**. El cliente puede necesitar una molienda
específica según **su método de preparación** (prensa francesa, filtro,
máquina de espresso, moka, cold brew…). Hoy el checkout **no tiene ningún
campo** para que el cliente comunique eso, y el tostador tiene que adivinar
o escribir al cliente por fuera del flujo.

## Objetivo

Que en el checkout el cliente pueda dejar anotado **cómo quiere la molienda**
y el método de preparación, y que eso llegue al tostador (orden en `/admin`
y mensaje de WhatsApp del canal manual) sin pasos extra.

## Tabla de referencia (método → molienda sugerida)

| Método de preparación | Molienda sugerida |
|---|---|
| Máquina de espresso | Fina |
| Moka italiana | Media-fina |
| Filtro de goteo / drip | Media |
| Pour-over (V60, Chemex) | Media-fina |
| Prensa francesa | Gruesa |
| Cold brew | Gruesa |
| Sin molienda (grano entero) | — |

## Alcance

### 1. Backend (`../CoffeeProyect`)

- [x] Migración **013**: `orders.grind_note VARCHAR(200)` opcional (texto
      libre ya compuesto por el front, p. ej. `"Molido media — prensa francesa"`).
      Columna aditiva, default NULL; órdenes históricas quedan intactas.
- [x] `domain.Order.GrindNote *string` + store (insert/scan/update como
      `gateway_fee_cents`).
- [x] `PlaceOrder` acepta `grind_note` en el body (validar largo ≤ 200,
      sanitizar saltos de línea).
- [x] Exponer en `GET /orders/{id}` y en el listado admin.

### 2. Frontend (`this repo`)

- [x] **Checkout**: tarjeta «Preparación y molienda»:
      - radio: *En grano entero* / *Molido*;
      - select: método de preparación (tabla de arriba);
      - textarea opcional (≤ 200 chars) para cualquier precisión extra;
      - texto de ayuda con la molienda sugerida para el método elegido;
      - compone el string final y lo manda como `grind_note`.
- [x] **Recordatorio en el front** (home, bajo el hero): sticker/banner corto tipo:
      *«¿En grano o molido? Al pagar dinos tu método de preparación y te
      ajustamos la molienda.»* Enlazando al checkout o a una mini-guía.
- [x] **Orden** (`/orders/{id}`) y **/admin**: mostrar la nota de molienda
      cuando exista.
- [x] **WhatsApp** (`src/lib/whatsapp.ts`): incluir la nota en el mensaje
      prellenado del canal manual.

### 3. Tests

- [x] Backend: `PlaceOrder` con/sin nota; validación de largo.
- [ ] Frontend: checkout (compone la nota), orden y admin muestran la nota;
      WhatsApp la incluye.
- [ ] e2e: pedido con molienda se ve en `/admin`.

## Fuera de alcance (por ahora)

- Molienda por ítem (una nota global por pedido).
- Inventario de bolsas pre-molidas.
- Guía de molienda propia más allá del texto de ayuda.

## Decisiones abiertas

- ¿El recordatorio va en el **home** o en el **catálogo**? (Recomendación:
  home, bajo el hero, como sticker mural — el catálogo ya está lleno de
  fichas y el filtro de stock vacía la vista cuando todo está agotado.)
- ¿`grind_note` string compuesto (propuesto) o dos columnas
  (`grind_form` + `grind_method` + `grind_note`)? El string compuesto es más
  simple y basta para el tostador; las columnas separadas permitirían
  estadísticas por método (no es objetivo actual).