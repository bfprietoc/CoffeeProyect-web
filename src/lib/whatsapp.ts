import type { Order } from "@/lib/types";
import { formatPrice } from "@/lib/format";

/**
 * Canal de pago manual por WhatsApp (Fase 5 del PRODUCTION_PLAN).
 *
 * El número se configura en build time con `NEXT_PUBLIC_WHATSAPP_NUMBER`
 * (formato internacional, solo dígitos: "573001234567"). Sin valor, el canal
 * manual queda oculto y el checkout cae en el comportamiento anterior.
 *
 * Se lee como función (no constante a import time) para ser falsificable en
 * tests (vi.stubEnv), igual que `payments.ts`.
 */
export function whatsappNumber(): string {
  return process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";
}

/** Hay canal manual disponible (número configurado). */
export function whatsappConfigured(): boolean {
  return whatsappNumber().length > 0;
}

/**
 * Link `wa.me` con el resumen del pedido prellenado. No envía nada por su
 * cuenta: el cliente abre el chat y manda el mensaje (decisión de producto:
 * sin auto-envío).
 */
/**
 * Link genérico para consultas sobre cafés (botón flotante): mensaje
 * pre-llenado corto para bajar la fricción de empezar la charla.
 */
export function buildWhatsAppGeneralLink(): string {
  const text = "Hola Beardtisan 👋 Tengo una pregunta sobre sus cafés.";
  return `https://wa.me/${whatsappNumber()}?text=${encodeURIComponent(text)}`;
}

/**
 * Link de soporte con el id del pedido pre-llenado (tarjeta de la orden):
 * el tostador sabe al instante de qué pedido hablan.
 */
export function buildWhatsAppSupportLink(orderId: string): string {
  const text =
    `Hola Beardtisan 👋 Tengo una consulta sobre mi pedido ` +
    `${orderId.slice(0, 8)}.`;
  return `https://wa.me/${whatsappNumber()}?text=${encodeURIComponent(text)}`;
}

export function buildWhatsAppOrderLink(order: Order): string {
  const items = order.items
    .map((it) => `${it.quantity}× ${it.coffee_name}`)
    .join(", ");
  const grind = order.grind_note ? ` Molienda: ${order.grind_note}.` : "";
  const text =
    `Hola Beardtisan 👋 Quiero coordinar el pago de mi pedido ` +
    `${order.id.slice(0, 8)} (${formatPrice(order.total_cents, order.currency)}): ` +
    `${items}.${grind} Prefiero pagar por transferencia, Nequi o Bre-B directo, ` +
    `sin recargo de pasarela. ¿Me pasan los datos?`;
  return `https://wa.me/${whatsappNumber()}?text=${encodeURIComponent(text)}`;
}