"use client";

import type { Order } from "@/lib/types";
import { RETRYABLE_PAYMENT_STATUSES } from "@/lib/types";
import { buildWhatsAppOrderLink, whatsappConfigured } from "@/lib/whatsapp";

/**
 * Sección de pago para órdenes del canal manual (WhatsApp): el cliente
 * coordina el pago con el tostador y el admin lo marca pagada. Se muestra
 * mientras el pago sea reintachable (pending/failed) y la orden no esté
 * cancelada. Sin número configurado no renderiza nada.
 */
export function ManualPaymentSection({ order }: { order: Order }) {
  if (!whatsappConfigured()) return null;
  if (order.status === "cancelled") return null;
  if (!RETRYABLE_PAYMENT_STATUSES.includes(order.payment_status)) return null;

  return (
    <section
      data-testid="manual-payment-section"
      className="mt-6 border-[2.5px] border-foreground bg-card p-4 shadow-hard-sm"
    >
      <h2 className="font-display text-2xl uppercase">Pago por WhatsApp</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Te atenderemos para coordinar el pago (Nequi o transferencia). Tienes
        24 h para concretarlo; después el pedido se cancela y el stock vuelve
        al catálogo.
      </p>
      <a
        href={buildWhatsAppOrderLink(order)}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="whatsapp-link"
        className="mt-3 inline-block border-[2.5px] border-foreground bg-zine-green px-4 py-2 font-bold text-white uppercase shadow-hard-sm transition-all hover:bg-zine-orange hover:shadow-none motion-safe:hover:translate-x-[1px] motion-safe:hover:translate-y-[1px]"
      >
        💬 Contactar al tostador
      </a>
    </section>
  );
}