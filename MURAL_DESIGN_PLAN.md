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

- [x] `globals.css`: nuevos tokens oklch mapeados a la paleta 43 (paper/ink/yellow/pink/blue/orange/green/red) conservando la convención shadcn (`--primary`, `--accent`, `--destructive`, etc.); dark mode queda como está hasta Fase 7
- [x] `layout.tsx`: fuentes vía `next/font` — `Anton` (display), `Karla` (sans), `Caveat` (hand), `Space Mono` (mono); variables `--font-display`, `--font-hand`
- [x] Componentes nuevos en `src/components/ui/`:
  - [x] `sticker.tsx` — círculo rotado con texto (variantes: stock-bajo, agotado, destacado)
  - [x] `tape.tsx` — cinta adhesiva decorativa (aria-hidden)
  - [x] `ficha-card.tsx` — card con strip + sombra dura + rotación por posición (respeta `prefers-reduced-motion`)
  - [x] `marquee.tsx` — banda animada, pausa en hover, `aria-hidden` del contenido duplicado
  - [x] `hand-note.tsx` — anotación Caveat rotada
- [x] `BeanField.tsx` — wrapper client-side del canvas de granos (porter de `makeBeanField` en `data.js`), props: `count`, `roast`, `opacity`; **se monta solo en el layout público**, `pointer-events:none`, `z-index:-1`, respeta `prefers-reduced-motion` (canvas estático o desactivado) — *montaje en layout: Fase 1*
- [x] Verificar contraste AA: ink sobre paper (pasa), texto crema sobre banda ink (pasa), mutes revisados uno por uno — *pendiente audit fino en Fase 10*
- [x] Tests: smoke tests de los primitives nuevos (12 tests) — commit `331245d`, 169/169 verdes

## Fase 1 — Layout público (header + footer)

- [x] Header: wordmark en Anton dentro de caja ink con sombra dura (eq. `.brand` de 02-tactile adaptado), links Karla 700 uppercase; `header-actions.tsx` y `login-prompt.tsx` conservan funcionalidad intacta
- [x] Footer: banda superior ink 3px, texto Karla 700 uppercase, 3 columnas (marca / enlace / coords)
- [x] Marquee en el header inferior SOLO en home (props `showMarquee`)
- [x] Actualizar tests de layout existentes (los que chequeen textos/estructura del header)

## Fase 2 — Home (página pública)

- [x] Hero: titular Anton gigante (clamp 44-104px) con `.l2` pink-stroke y `.l3` sobre azul; `hand-note` debajo
- [x] Bloque intro Karla con borde ink + sombra dura (eq. `p` del hero 43)
- [x] Sección lotes destacados: grid de `ficha-card` (3-col → 1-col mobile)
- [x] Marquee de precios/destacados entre hero y lotes
- [x] Botón CTA verde con sombra dura hacia `/coffees`
- [x] Actualizar `page.test.tsx` si estructura cambia

## Fase 3 — Catálogo `/coffees` (la pantalla más vista)

- [x] `coffee-card.tsx` → `ficha-card`: strip con `LOTE L-xx` + región, título Anton, farm/productor muted, tabla proceso/tueste/formato/stock, notas itálicas, precio Anton + botón verde
- [x] `stock-badge.tsx` → sticker circular: "¡quedan N!" (pink) si stock ≤ 8, "AGOTADO" (red) si 0
- [x] `waitlist-form.tsx`: botón "avísame" gris (eq. `.out button`) + form con inputs de estilo lab (borde 2px ink, mono)
- [x] `coffee-filters.tsx`: chips Karla uppercase con borde ink (activo = fondo ink texto paper); selects conservan `<select>` nativo (accesibilidad) con estilo de inputs lab
- [x] `pagination.tsx`: botones cuadrados con borde ink + sombra dura, página activa fondo ink
- [x] `quick-add-button.tsx`: botón verde sombra dura; estado "agregado" con feedback textual (no solo color)
- [x] Loading (`loading.tsx`) y error (`error.tsx`): mantener estructura, restyling de skeletons a paper/ink
- ~~⚠️ WIP en `coffees/[id]/page.tsx`~~ — RESUELTO: el archivo está limpio y `tsc --noEmit` pasa con 0 errores (2026-12-09). Fase 4 desbloqueada.

## Fase 4 — Ficha de café `/coffees/[id]` (desbloqueada)
- [x] Ficha grande estilo lab: strip ink, título Anton gigante, tabla completa (productor, finca, coords, proceso, tueste, altitud), notas de cata como lista con viñetas ✦, precio Anton grande + add-to-cart
- [x] `not-found.tsx` y `error.tsx` del segmento: sticker "agotado/extraviado"

## Fase 5 — Carrito `/cart`

- [x] Ítems como filas de ficha (strip con nombre, precio Anton, `quantity-stepper` con botones cuadrados ink)
- [x] Resumen: caja paper con borde ink + sombra dura; total en Anton
- [x] Estados vacíos: hand-note + CTA al catálogo
- [x] Botones: verde comprar / outline cancelar, sombra dura

## Fase 6 — Checkout `/checkout`

- [x] `address-form.tsx` / `address-selector.tsx`: inputs con borde 2px ink, labels mono uppercase 9-10px (eq. tabla lab), errores `role=alert` en red
- [x] `validation-summary.tsx`: caja roja borde ink + sombra dura, lista ✗
- [x] Resumen del pedido como ficha con strip
- [x] CTA final grande verde

## Fase 7 — Pedidos `/orders` + `/orders/[id]`

- [x] `order-status-badge.tsx` y `payment-badge.tsx` → stickers/chips con la paleta 43 (verde paid, yellow processing, blue shipped, red cancelled, grey delivered)
- [x] Timeline de pedido con reglas dashed ink
- [x] `cancel-order-button.tsx`: outline rojo, sombra dura
- [x] `payment-section.tsx`: intacto funcionalmente (gated por `NEXT_PUBLIC_PAYMENTS_ENABLED`), solo restyling

## Fase 8 — Cuenta `/account` + auth `/login` `/register`

- [x] `profile-form.tsx`, `address-list.tsx`: inputs lab, cards de dirección como mini-fichas
- [x] Auth: tarjeta central con sombra dura grande (10px), wordmark Anton arriba, `google-login-button.tsx` con borde ink (icono intacto)
- [x] Admin login (`admin-login-form.tsx`): mismo tratamiento con strip ink "ACCESO RESTRINGIDO"

## Fase 9 — Admin `/admin` (mayor superficie de componentes)

- [x] Tabs como chips grandes ink/paper
- [x] `orders-tab.tsx` + `admin-order-row.tsx`: filas estilo bitácora (mono, borders dashed); botones "Marcar pagada" (verde) y "Cancelar pedido" (rojo) con sombra dura; mantener `data-testid`/roles
- [x] `coffees-tab.tsx` + `coffee-form.tsx`: form lab completo, validaciones visibles con `role=alert`
- [x] `stock-panel.tsx`: tabla mono con badges de stock (sticker si ≤ 8)
- [x] ⚠️ No cambiar lógica de mutations (`useAdminMarkPaid`, `useAdminCancelOrder`, etc.) — solo presentación

## Fase 10 — Estados globales + pulido

- [x] `not-found.tsx` global: sticker gigante + hand-note
- [x] Loading states: skeletons en paper con borders ink (no grises genéricos)
- [x] `prefers-reduced-motion`: desactivar marquee, rotaciones de hover y repulsión del cursor en BeanField
- [x] Mobile audit: rotaciones de cards fuera en <700px (eq. media query de la demo), marquee truncado, tipografías con clamp
- [x] Audit de performance: BeanField con `requestAnimationFrame` pausado cuando el tab no es visible (`document.visibilityState`) y cuando el canvas sale del viewport (IntersectionObserver)
- [x] `npm run test` verde (157+ tests) + `tsc --noEmit` sin errores nuevos (los 2 del WIP cuentan como pre-existentes) + `npm run e2e` si aplica

---

## Ejecución (2026-12-09 → 2026-12-10, rama `feat/mural-fase-0`)

Todas las fases ejecutadas y commiteadas. **La identidad final pivoteó de
la demo 43 a la demo 32** (`32-zine-granos.html`) por pedido del dueño:
paleta en hex exactos (`#f5f0e0` paper, `#1d1a14` ink, `#f0567a` pink,
`#3457d5` blue, `#f5c531` yellow, `#f0762b` orange, `#3f8f5f` green,
`#bb2222` red stickers, cinta `#f0c631`), granos de la demo 32
(240, opacidad 0.85).

Trabajo adicional sobre el plan original (todo aprobado por el dueño):

- **Header doodle**: `DoodleLink` con los 3 tonos de la demo 32 (`.d1`
  green, `.d2` yellow, `.cta` ink+sombra rosa); carrito como chip ink.
- **Cantidades desde las cards**: `QuickAddButton` con stepper −/n/+
  (tope = stock del lote) en home y catálogo.
- **Agotados en home**: `getFeaturedCoffees` sin filtro `available`.
- **Cinta en las fichas**: `Tape` (cinta exacta de la demo) en el borde
  superior de cada card de café y la tarjeta del detalle.
- **Curva de tueste (demo 12) en el hero**: `RoastCurve` — se dibuja con
  el scroll, más grande, sticky al hover, captura de rueda con la página
  quieta hasta completar el tueste, replay al subir al tope, fase
  Maillard en halo yellow + chip MAILLARD, chip DROP con línea guía que
  aparece al completar la curva.
- **Granos que se tuestean**: store externo `roast-sync` — la curva
  empuja el tueste global y los granos del fondo van de verde crudo
  (claritos) a café profundo (más oscuro que el tope de la demo) a
  medida que sube la curva; fuera del home vuelven a crudo.
- **A11y**: CTAs-navegación como `<Link>` real + `buttonVariants`
  (sin `Button render=`, evita el warning `nativeButton` de Base UI);
  `matchMedia` stub en el setup de tests.

Desviaciones menores respecto al texto original del plan
(todas presentacionales):

- **Fase 1**: el marquee va entre hero y lotes en la home (Fase 2), no en
  el header — evita chrome pesado en todas las rutas.
- **Fase 2**: el hero usa bloque pink-stroke en la línea 2 (eq. demo 43)
  en vez de `.l3` sobre azul.
- **Fase 3**: `coffee-card` usa stickers circulares solo para stock bajo /
  agotado; el `StockBadge` rectangular queda solo en la ficha de detalle
  (evita duplicar el mismo dato dos veces en la card).
- **Fase 4**: la ficha de detalle no tiene strip `LOTE L-xx` (el seed no
  tiene código de lote); usa finca+región en mono como sustituto.
- **Fase 6/7 del plan** (ejecutadas juntas en el commit "fase 6"): los
  badges de estado conservan la paleta semántica shadcn con borde ink +
  mono en vez de re-mapearse a la paleta zine; no hay timeline de pedido
  (el backend no expone timestamps por estado — requeriría cambio de API).
- **Fase 9**: el admin no tiene strip "ACCESO RESTRINGIDO"; el login usa
  la misma tarjeta ficha que el auth.
- La numeración de los commits agrupa: fase 1+2 juntas, y las fases
  6+7+8 del plan en un solo commit "fase 6".

Verificación final: `tsc --noEmit` limpio · 193/193 tests · lint 0
errores/warnings · `npm run build` OK con PPR intacto.

## Reglas del juego (heredadas del repo)

1. ~~**Nunca commitear**: `public/tetris.html`, `src/components/ui/copy-link.tsx`, `public/landings/` (showroom), WIP de `coffees/[id]/page.tsx`~~ — RESUELTO: tetris y copy-link eliminados a pedido del dueño; el showroom `public/landings/` SÍ se versionó (`285b0eb`) como referencia de diseño; `coffees/[id]` quedó limpio.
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