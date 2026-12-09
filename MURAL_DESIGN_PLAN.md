# MURAL_DESIGN_PLAN — Demo 43 como identidad del frontend

> **Estado:** PLAN — pendiente de aprobación del dueño
> **Fecha:** 2026-12-09
> **Rama:** `feat/mural-design-system` (off `develop` @ `3351ad8`, alineado con `main`)
> **Referencia visual:** `public/landings/43-mural.html` (mural zine × lab × granos)
> **Referencia de código compartido:** `public/landings/data.js` (helpers canvas/WebGL reutilizables)

## 0. Qué es la demo 43 (lo que hay que replicar)

| Elemento | Especificación de la demo 43 |
|---|---|
| Tipografía display | `Anton` — uppercase, line-height .92-.106, para títulos y precios |
| Tipografía cuerpo | `Karla` 400/500/700 + itálicas |
| Tipografía datos | `IBM Plex Mono` + `Space Mono` — mayúsculas con letter-spacing .1-.16em para etiquetas |
| Tipografía mano | `Caveat` 700 — anotaciones sueltas (`.hand`), rotadas -3° |
| Paleta base | paper `#f5f0e0`, ink `#1d1a14`, yellow `#f5c531`, pink `#f0567a`, blue `#3457d5`, orange `#f0762b`, green `#3f8f5f`, red `#c0392b` |
| Cards "fichas" | `border: 2.5px solid ink` + `box-shadow: 6px 6px 0 ink` + rotaciones alternas (-0.8°, 0.7°, -0.5° vía `nth-child`) + hover endereza y eleva |
| Strip de ficha | banda ink con texto mono amarillo/crema (eq. `.ficha .strip`) |
| Stickers | círculos 56px rotados 10° con borde ink ("¡quedan 6!", "agotado") |
| Cinta adhesiva | `.tape` — rectángulo translúcido rotado sobre el card |
| Fondos de granos | canvas fijo `opacity:.34`, `roast 1.0`, 260 granos (`makeBeanField`), huyen del cursor |
| Botones | Karla 700 uppercase, fondo green (default) / orange (hover), borde ink 2.5px, sombra dura 3px |
| Marquee | banda ink con texto Anton, separadores ✦ en yellow/pink, CSS animation |
| Reglas de tablas | tablas `td` con borde dashed, keys mono 9px muted, values 700 right-aligned |

**Nota de integración:** la demo usa Google Fonts por CDN. En el front real van vía
`next/font/google` (Anton, Karla, Caveat, IBM_Plex_Mono o Space_Mono) — sin CDN en runtime.

## 1. Criterio de división

Por **capa de riesgo**: primero los cimientos (tokens, primitives, canvas), después las
pantallas de menor tráfico (auth, account), al final las de mayor tráfico y tests
(catálogo, carrito, checkout, admin). Cada fase es un PR chico a `develop` con CI verde.

---

## Fase 0 — Fundamentos (tokens + primitives)

- [ ] `globals.css`: nuevos tokens oklch mapeados a la paleta 43 (paper/ink/yellow/pink/blue/orange/green/red) conservando la convención shadcn (`--primary`, `--accent`, `--destructive`, etc.); dark mode queda como está hasta Fase 7
- [ ] `layout.tsx`: fuentes vía `next/font` — `Anton` (display), `Karla` (sans), `Caveat` (hand), `Space Mono` (mono); variables `--font-display`, `--font-hand`
- [ ] Componentes nuevos en `src/components/ui/`:
  - [ ] `sticker.tsx` — círculo rotado con texto (variantes: stock-bajo, agotado, destacado)
  - [ ] `tape.tsx` — cinta adhesiva decorativa (aria-hidden)
  - [ ] `ficha-card.tsx` — card con strip + sombra dura + rotación por posición (respeta `prefers-reduced-motion`)
  - [ ] `marquee.tsx` — banda animada, pausa en hover, `aria-hidden` del contenido duplicado
  - [ ] `hand-note.tsx` — anotación Caveat rotada
- [ ] `BeanField.tsx` — wrapper client-side del canvas de granos (porter de `makeBeanField` en `data.js`), props: `count`, `roast`, `opacity`; **se monta solo en el layout público**, `pointer-events:none`, `z-index:-1`, respeta `prefers-reduced-motion` (canvas estático o desactivado)
- [ ] Verificar contraste AA: ink sobre paper (pasa), texto crema sobre banda ink (pasa), mutes revisados uno por uno
- [ ] Tests: smoke tests de los primitives nuevos + snapshot de tokens

## Fase 1 — Layout público (header + footer)

- [ ] Header: wordmark en Anton dentro de caja ink con sombra dura (eq. `.brand` de 02-tactile adaptado), links Karla 700 uppercase; `header-actions.tsx` y `login-prompt.tsx` conservan funcionalidad intacta
- [ ] Footer: banda superior ink 3px, texto Karla 700 uppercase, 3 columnas (marca / enlace / coords)
- [ ] Marquee en el header inferior SOLO en home (props `showMarquee`)
- [ ] Actualizar tests de layout existentes (los que chequeen textos/estructura del header)

## Fase 2 — Home (página pública)

- [ ] Hero: titular Anton gigante (clamp 44-104px) con `.l2` pink-stroke y `.l3` sobre azul; `hand-note` debajo
- [ ] Bloque intro Karla con borde ink + sombra dura (eq. `p` del hero 43)
- [ ] Sección lotes destacados: grid de `ficha-card` (3-col → 1-col mobile)
- [ ] Marquee de precios/destacados entre hero y lotes
- [ ] Botón CTA verde con sombra dura hacia `/coffees`
- [ ] Actualizar `page.test.tsx` si estructura cambia

## Fase 3 — Catálogo `/coffees` (la pantalla más vista)

- [ ] `coffee-card.tsx` → `ficha-card`: strip con `LOTE L-xx` + región, título Anton, farm/productor muted, tabla proceso/tueste/formato/stock, notas itálicas, precio Anton + botón verde
- [ ] `stock-badge.tsx` → sticker circular: "¡quedan N!" (pink) si stock ≤ 8, "AGOTADO" (red) si 0
- [ ] `waitlist-form.tsx`: botón "avísame" gris (eq. `.out button`) + form con inputs de estilo lab (borde 2px ink, mono)
- [ ] `coffee-filters.tsx`: chips Karla uppercase con borde ink (activo = fondo ink texto paper); selects conservan `<select>` nativo (accesibilidad) con estilo de inputs lab
- [ ] `pagination.tsx`: botones cuadrados con borde ink + sombra dura, página activa fondo ink
- [ ] `quick-add-button.tsx`: botón verde sombra dura; estado "agregado" con feedback textual (no solo color)
- [ ] Loading (`loading.tsx`) y error (`error.tsx`): mantener estructura, restyling de skeletons a paper/ink
- [ ] ⚠️ `coffees/[id]/page.tsx` tiene WIP del dueño (Badge/CopyLink, 2 errores tsc pre-existentes) — **NO tocar en esta fase**; coordinar con el dueño antes de Fase 4

## Fase 4 — Ficha de café `/coffees/[id]` (BLOQUEADA por WIP)

- [ ] Depende de que el dueño commitee o descarte su WIP en esa página
- [ ] Ficha grande estilo lab: strip ink, título Anton gigante, tabla completa (productor, finca, coords, proceso, tueste, altitud), notas de cata como lista con viñetas ✦, precio Anton grande + add-to-cart
- [ ] `not-found.tsx` y `error.tsx` del segmento: sticker "agotado/extraviado"

## Fase 5 — Carrito `/cart`

- [ ] Ítems como filas de ficha (strip con nombre, precio Anton, `quantity-stepper` con botones cuadrados ink)
- [ ] Resumen: caja paper con borde ink + sombra dura; total en Anton
- [ ] Estados vacíos: hand-note + CTA al catálogo
- [ ] Botones: verde comprar / outline cancelar, sombra dura

## Fase 6 — Checkout `/checkout`

- [ ] `address-form.tsx` / `address-selector.tsx`: inputs con borde 2px ink, labels mono uppercase 9-10px (eq. tabla lab), errores `role=alert` en red
- [ ] `validation-summary.tsx`: caja roja borde ink + sombra dura, lista ✗
- [ ] Resumen del pedido como ficha con strip
- [ ] CTA final grande verde

## Fase 7 — Pedidos `/orders` + `/orders/[id]`

- [ ] `order-status-badge.tsx` y `payment-badge.tsx` → stickers/chips con la paleta 43 (verde paid, yellow processing, blue shipped, red cancelled, grey delivered)
- [ ] Timeline de pedido con reglas dashed ink
- [ ] `cancel-order-button.tsx`: outline rojo, sombra dura
- [ ] `payment-section.tsx`: intacto funcionalmente (gated por `NEXT_PUBLIC_PAYMENTS_ENABLED`), solo restyling

## Fase 8 — Cuenta `/account` + auth `/login` `/register`

- [ ] `profile-form.tsx`, `address-list.tsx`: inputs lab, cards de dirección como mini-fichas
- [ ] Auth: tarjeta central con sombra dura grande (10px), wordmark Anton arriba, `google-login-button.tsx` con borde ink (icono intacto)
- [ ] Admin login (`admin-login-form.tsx`): mismo tratamiento con strip ink "ACCESO RESTRINGIDO"

## Fase 9 — Admin `/admin` (mayor superficie de componentes)

- [ ] Tabs como chips grandes ink/paper
- [ ] `orders-tab.tsx` + `admin-order-row.tsx`: filas estilo bitácora (mono, borders dashed); botones "Marcar pagada" (verde) y "Cancelar pedido" (rojo) con sombra dura; mantener `data-testid`/roles
- [ ] `coffees-tab.tsx` + `coffee-form.tsx`: form lab completo, validaciones visibles con `role=alert`
- [ ] `stock-panel.tsx`: tabla mono con badges de stock (sticker si ≤ 8)
- [ ] ⚠️ No cambiar lógica de mutations (`useAdminMarkPaid`, `useAdminCancelOrder`, etc.) — solo presentación

## Fase 10 — Estados globales + pulido

- [ ] `not-found.tsx` global: sticker gigante + hand-note
- [ ] Loading states: skeletons en paper con borders ink (no grises genéricos)
- [ ] `prefers-reduced-motion`: desactivar marquee, rotaciones de hover y repulsión del cursor en BeanField
- [ ] Mobile audit: rotaciones de cards fuera en <700px (eq. media query de la demo), marquee truncado, tipografías con clamp
- [ ] Audit de performance: BeanField con `requestAnimationFrame` pausado cuando el tab no es visible (`document.visibilityState`) y cuando el canvas sale del viewport (IntersectionObserver)
- [ ] `npm run test` verde (157+ tests) + `tsc --noEmit` sin errores nuevos (los 2 del WIP cuentan como pre-existentes) + `npm run e2e` si aplica

---

## Reglas del juego (heredadas del repo)

1. **Nunca commitear**: `public/tetris.html`, `src/components/ui/copy-link.tsx`, `public/landings/` (showroom), WIP de `coffees/[id]/page.tsx`
2. **Flujo por fase**: rama `feat/mural-fase-N` off develop → PR → CI (quality + e2e) → merge squash a develop
3. **Tests antes que merge**: cada fase deja `npm test` verde; si cambia markup, actualizar los tests de ese componente en el mismo PR
4. **Accesibilidad no negociable**: `aria-hidden` en decorativos (tape, granos, marquee duplicado), focus visible (ring ink 2px), contraste AA, navegación por teclado intacta
5. **Funcionalidad intocada**: mutations, query hooks, validaciones y gates (pagos, admin) NO se modifican — solo presentación
6. **Release**: al final, PR develop→main + tag (v1.3.0 — breaking visual) cuando el dueño apruebe

## Orden sugerido de ejecución

```
Fase 0 (cimientos) ──► Fase 1 (layout) ──► Fase 2 (home)
      │
      ├─► Fase 3 (catálogo) ──► [desbloqueo WIP] ──► Fase 4 (ficha)
      ├─► Fase 5 (cart) ──► Fase 6 (checkout)
      ├─► Fase 7 (órdenes) ──► Fase 8 (cuenta/auth)
      └─► Fase 9 (admin) ──► Fase 10 (pulido global) ──► Release v1.3.0
```

Fases 5-9 son independientes entre sí después de Fase 0: se pueden paralelizar o saltar.