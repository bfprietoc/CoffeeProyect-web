# EMAILS_PLAN.md — Correos transaccionales por estado de pedido

Estado: **propuesto** (pendiente de las decisiones del checkpoint 0)
Alcance: **backend únicamente** (el web no cambia ni se releasea por esto).

## Objetivo

Que cada pedido tenga constancia por correo en los tres momentos que importan,
sin convertir la tienda en spam:

| # | Disparador | Correo | Contenido |
|---|------------|--------|-----------|
| 1 | `order created` (queda pendiente) | «Recibimos tu pedido» | resumen + total; **bloque de pago según canal**: link de Wompi, o instrucciones (transferencia/Nequi/Bre-B) + link a WhatsApp; TTL del canal manual |
| 2 | `paid` (webhook wompi o admin marca pagada) | «Pago recibido» | comprobante simple: pedido, total pagado, canal; siguiente paso (preparación/envío) |
| 3 | `delivered` (admin pasa estado a entregado) | «Tu pedido fue entregado» | cierre corto + agradecimiento |

Principios:
- **Solo transaccional**: nada de marketing, promos ni newsletter en estos correos.
- **Cortos y claros**: encabezado con marca, cuerpo de 3–6 líneas, pie con nombre de la tienda.
- **Idioma es-CO**, precios formateados como en la tienda (`$ 35.000`).
- **Best-effort**: un fallo de correo NUNCA falla el pedido ni el webhook; se loguea.

## Decisiones de diseño

- **Generación en Go** (sin servicios externos de plantillas):
  - plantillas con `html/template` (versión HTML) y `text/template` (versión texto
    alternativa para clients que no muestran HTML), embebidas con `embed.FS`
    desde `internal/email/templates/`.
  - un struct `email.Data` por template (nombres de café, cantidades, total,
    link de pago, instrucción de molienda…) — los datos salen de la orden,
    que ya guarda `customer_name` / `customer_email` (migración 015).
- **Envío**: interfaz `email.Sender` con tres implementaciones:
  - `resend` — API HTTP de Resend vía `net/http` (sin dependencias nuevas);
  - `log` — escribe el correo completo al log / archivo (dev y verificación);
  - `off` — no envía (kill-switch).
  Selección por env `EMAIL_PROVIDER=resend|log|off`.
- **Config** (env, como el resto del backend):
  - `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_FROM` (p. ej.
    `Beardtisan <pedidos@beardtisan.com>`).
- **Disparadores** (todos ya existen como eventos/estado en el código):
  1. `CheckoutService.PlaceOrder` tras el commit de la orden;
  2. pago confirmado: webhook de Wompi + `Admin.MarkPaid` (canal manual);
  3. `OrderService.UpdateStatus` cuando el nuevo estado es `delivered`.
  Envío en goroutine con `recover` + timeout 5 s; error → `log.Printf`.

## Fases con checkpoints de confirmación

### Fase 0 — Decisiones (CHECKPOINT A: el dueño confirma)
- Proveedor: **Resend** (propuesto; alternativas: SendGrid, Mailgun, Amazon SES).
- ¿Los 3 correos o empezar con 2 (creado + pagado) y agregar entregado después?
- Remitente: `pedidos@beardtisan.com` (propuesto) sobre el dominio ya en DNS.
- Salida de esta fase: respuestas del dueño; se fijan en este documento.

### Fase 1 — Fundamento Go + plantillas (backend)
- `internal/email/`: `sender.go` (interfaz + `Message`), `resend.go`, `log.go`,
  `templates.go` (embed + render), `templates/order_created.{html,txt}.tmpl`,
  `templates/order_paid.{html,txt}.tmpl`, `templates/order_delivered.{html,txt}.tmpl`.
- `cmd/email-preview`: CLI que renderiza los 3 templates con datos de ejemplo a
  `/tmp/emails/*.html` para revisarlos en el navegador sin enviar nada.
- Tests Go: render golden por template; escape correcto (nombre/nota con `<`, `&`,
  `'` — XSS en plantillas); fallback cuando falta un dato (p. ej. sin `grind_note`).
- **CHECKPOINT B**: el dueño abre los 3 HTML de `/tmp/emails/` y aprueba copy y
  diseño antes de conectar disparadores.
- Verificación: `go test ./internal/email/... ./cmd/email-preview/...` y
  `go run ./cmd/email-preview` → abrir `/tmp/emails/order_created.html`.

### Fase 2 — Disparadores (backend)
- Cablear los 3 disparadores de la tabla; `EMAIL_PROVIDER=log` en dev.
- **CHECKPOINT C**: validación local end-to-end sin enviar correo real:
  1. levanta el backend dev con `EMAIL_PROVIDER=log`;
  2. crea pedido con el seed de dev → ver «Recibimos tu pedido» en el log;
  3. marca pagada vía `POST /admin/orders/{id}/mark-paid` → segundo correo;
  4. pasa estado a entregado vía `PATCH /admin/orders/{id}/status` → tercero.
- Verificación: `go test ./...` verde + los 3 correos en el log.

### Fase 3 — Dominio y DNS (CHECKPOINT D: el dueño pega los registros)
- Alta del dominio `beardtisan.com` en Resend; el dashboard entrega los registros:
  SPF (`TXT` en el root), DKIM (`CNAME`/`TXT` por selector), DMARC
  (`TXT _dmarc`).
- El dueño los pega en Cloudflare (DNS ya vive ahí); se verifica con
  `dig TXT beardtisan.com`, `dig TXT _dmarc.beardtisan.com` y el estado
  «verified» en Resend.
- Verificación extra: correo de prueba desde el dashboard de Resend → llega a
  Gmail sin carpeta de spam.

### Fase 4 — Producción (CHECKPOINT E: el dueño confirma recepción)
- `.env` del server: `EMAIL_PROVIDER=resend`, `RESEND_API_KEY=<secret>`,
  `EMAIL_FROM=...`; la key se maneja como `ADMIN_API_KEY` (no se imprime).
- Deploy del backend; pedido real de prueba con el correo del dueño → recibe los
  3 estados (spam solo posible en el primer envío; si pasa, se revisan DKIM/SPF).
- Verificación: cabeceras del correo muestran `dkim=pass` y `spf=pass`.

### Fase 5 — Release y monitoreo
- Tag + deploy con el skill de release/deploy de siempre (backend only).
- Monitoreo: el log de la api registra cada envío fallido (`email send failed`);
  sin métricas nuevas por ahora.

## Riesgos y notas
- **Entregabilidad**: depende de SPF/DKIM/DMARC (fase 3); sin eso, Gmail manda a
  spam. El dominio ya tiene Cloudflare delante — los registros van en el DNS
  público, no afectan el tunnel.
- **Tier gratis de Resend**: ~100 correos/día — suficiente para el volumen de la
  tienda; si se agota, el log guarda los fallidos y se puede reenviar a mano.
- **HTML de correo**: CSS inline simple, tablas o divs básicos, sin JS ni fuentes
  externas (Outlook/Gmail lo renderizan bien).
- **Sin unsubscribe**: son correos transaccionales ligados a una compra real;
  no aplica LEGISLATIVA de marketing. Si algún día hay newsletter, es otro plan.

## Fuera de alcance
- Marketing/newsletter, preferencias de correo, tracking de aperturas,
  notificaciones por WhatsApp (ya existen), cambios en el frontend.