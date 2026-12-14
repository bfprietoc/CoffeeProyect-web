"use client";

import { formatPrice } from "@/lib/format";
import type { ValidationResult } from "@/lib/types";

/**
 * Resumen de la validación de checkout (GET /checkout/validate): stock
 * disponible por ítem y total. Cuando `can_checkout` es false el backend
 * ya no deja crear la orden (422), así que se muestra el aviso y el total
 * solo cuenta los ítems disponibles.
 *
 * `gatewayFeeCents` (estimación del backend) activa el desglose
 * subtotal + recargo de pasarela + total a pagar; sin él (o con 0) se
 * muestra el total pelado como antes.
 */
export function ValidationSummary({
  result,
  gatewayFeeCents = 0,
}: {
  result: ValidationResult;
  gatewayFeeCents?: number;
}) {
  return (
    <section className="border-[2.5px] border-foreground bg-card p-4 shadow-hard-sm">
      <h2 className="font-display text-2xl uppercase">Disponibilidad y total</h2>

      <ul className="mt-3 divide-y">
        {result.items.map((item) => (
          <li key={item.coffee_id} className="flex flex-wrap items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{item.coffee_name}</p>
              <p className="text-sm text-muted-foreground">
                Cantidad: {item.quantity} · Stock disponible: {item.stock_bags}
              </p>
            </div>
            {item.available ? (
              <span className="text-sm font-bold text-zine-green">
                Disponible ✓
              </span>
            ) : (
              <span className="text-sm font-bold text-destructive">Sin stock suficiente</span>
            )}
          </li>
        ))}
      </ul>

      {!result.can_checkout && (
        <div className="mt-3 border-[2.5px] border-destructive bg-destructive/5 p-3 text-sm">
          <p className="font-bold text-destructive">
            No puedes completar la compra ahora mismo.
          </p>
          <p className="mt-1 text-muted-foreground">
            Revisa los ítems marcados como sin stock y ajusta tu carrito.
          </p>
        </div>
      )}

      {gatewayFeeCents > 0 ? (
        <div className="mt-4 flex flex-col gap-1.5 border-t-2 border-dashed border-foreground/30 pt-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Subtotal (precio de catálogo)</p>
            <p className="tabular-nums">{formatPrice(result.total_cents, result.currency)}</p>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Recargo de pasarela (Wompi)</p>
            <p data-testid="gateway-fee-line" className="tabular-nums">
              +{formatPrice(gatewayFeeCents, result.currency)}
            </p>
          </div>
          <div className="flex items-center justify-between border-t-2 border-dashed border-foreground/30 pt-2">
            <p className="text-sm text-muted-foreground">Total a pagar</p>
            <p className="font-display text-2xl tabular-nums">
              {formatPrice(result.total_cents + gatewayFeeCents, result.currency)}
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-foreground/30 pt-3">
          <p className="text-sm text-muted-foreground">
            {result.can_checkout ? "Total" : "Total de ítems disponibles"}
          </p>
          <p className="font-display text-2xl tabular-nums">
            {formatPrice(result.total_cents, result.currency)}
          </p>
        </div>
      )}
    </section>
  );
}
