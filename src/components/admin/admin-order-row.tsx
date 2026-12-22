"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api/client";
import type { Order, OrderStatus } from "@/lib/types";
import { CANCELLABLE_STATUSES, ORDER_STATUSES } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import {
  useAdminCancelOrder,
  useAdminDeleteOrder,
  useAdminMarkPaid,
  useAdminUpdateOrderStatus,
} from "@/lib/query/admin";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { PaymentBadge } from "@/components/orders/payment-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const STATUS_LABELS: Record<OrderStatus, string> = {
  confirmed: "Confirmado",
  processing: "En preparación",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

const selectClasses =
  "h-9 w-full border-2 border-foreground bg-background px-2.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

const dateFmt = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium" });

interface AdminOrderRowProps {
  order: Order;
}

/**
 * Fila de orden en el panel (GET /admin/orders + PATCH .../status).
 * Expandible: ítems, dirección completa y control de cambio de estado con
 * tracking number opcional (recomendado para «Enviado»).
 *
 * Nota: el backend NO valida transiciones de estado (cualquier estado es
 * aceptable desde cualquier otro) — documentado en FRONTEND_PLAN.md Fase 5.
 */
export function AdminOrderRow({ order }: AdminOrderRowProps) {
  const [expanded, setExpanded] = useState(false);
  const updateStatus = useAdminUpdateOrderStatus();
  const markPaid = useAdminMarkPaid();
  const cancelOrder = useAdminCancelOrder();
  const deleteOrder = useAdminDeleteOrder();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [newStatus, setNewStatus] = useState<OrderStatus>(order.status);
  const [tracking, setTracking] = useState(order.tracking_number ?? "");
  const [feedback, setFeedback] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const statusChanged = newStatus !== order.status;
  const trackingChanged = tracking.trim() !== (order.tracking_number ?? "");

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!statusChanged || updateStatus.isPending) return;
    setFeedback("");
    setErrorMessage("");
    try {
      await updateStatus.mutateAsync({
        id: order.id,
        body: {
          status: newStatus,
          ...(trackingChanged ? { tracking_number: tracking.trim() } : {}),
        },
      });
      setFeedback(`Estado actualizado a «${STATUS_LABELS[newStatus]}».`);
    } catch (err) {
      if (err instanceof ApiError && err.code === "PAYMENT_REQUIRED") {
        setErrorMessage("El pedido debe pagarse antes de pasar a «En preparación».");
      } else {
        setErrorMessage(
          err instanceof ApiError ? err.message : "No se pudo actualizar el pedido.",
        );
      }
    }
  }

  async function handleMarkPaid() {
    setFeedback("");
    setErrorMessage("");
    try {
      await markPaid.mutateAsync(order.id);
      setFeedback("Marcada como pagada ✓");
    } catch (err) {
      if (err instanceof ApiError && err.code === "PAYMENT_ALREADY_PAID") {
        setErrorMessage("Este pedido ya está pagado.");
      } else if (err instanceof ApiError && err.code === "PAYMENT_UNAVAILABLE") {
        setErrorMessage("Este pedido no se puede marcar pagado en su estado actual.");
      } else {
        setErrorMessage(
          err instanceof ApiError ? err.message : "No se pudo marcar como pagada.",
        );
      }
    }
  }

  async function handleCancel() {
    setFeedback("");
    setErrorMessage("");
    try {
      await cancelOrder.mutateAsync(order.id);
      setFeedback("Cancelada ✓ (stock restaurado)");
    } catch (err) {
      if (err instanceof ApiError && err.code === "NOT_CANCELLABLE") {
        setErrorMessage("Este pedido no se puede cancelar en su estado actual.");
      } else {
        setErrorMessage(
          err instanceof ApiError ? err.message : "No se pudo cancelar el pedido.",
        );
      }
    }
  }

  const isCancellable = CANCELLABLE_STATUSES.includes(order.status);
  const isPendingPayment = order.payment_status === "pending";
  const itemCount = order.items.reduce((sum, it) => sum + it.quantity, 0);

  return (
    <li className="flex flex-col">
      {/* Fila colapsada */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <div className="min-w-28">
          <p className="font-mono text-sm font-medium">#{order.id.slice(0, 8)}</p>
          <p className="font-mono text-xs text-muted-foreground">
            {dateFmt.format(new Date(order.created_at))}
          </p>
        </div>
        <div className="min-w-32 flex-1">
          <p data-testid="admin-order-customer" className="text-sm">
            {order.customer_name || order.customer_email || "Comprador sin dato"}
          </p>
          {order.customer_email && order.customer_name ? (
            <p className="font-mono text-xs text-muted-foreground">
              {order.customer_email}
            </p>
          ) : null}
          <p className="font-mono text-xs">
            {order.shipping_city}, {order.shipping_department}
          </p>
          <p className="text-xs text-muted-foreground">
            {itemCount} {itemCount === 1 ? "bolsa" : "bolsas"}
          </p>
        </div>
        <div>
          <p className="font-bold tabular-nums">
            {formatPrice(order.total_cents, order.currency)}
          </p>
          {order.gateway_fee_cents ? (
            <p className="text-xs text-muted-foreground">
              incl. recargo pasarela {formatPrice(order.gateway_fee_cents, order.currency)}
            </p>
          ) : null}
          {order.grind_note ? (
            <p data-testid="admin-order-grind-note" className="text-xs text-muted-foreground">
              molienda: {order.grind_note}
            </p>
          ) : null}
        </div>
        <PaymentBadge status={order.payment_status} />
        {order.payment_channel && (
          <span
            data-testid="payment-channel-badge"
            title={
              order.payment_channel === "wompi"
                ? "Pago en línea vía Wompi"
                : "Pago coordinado por WhatsApp (admin marca pagada)"
            }
            className="border border-foreground/40 px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-muted-foreground uppercase"
          >
            {order.payment_channel === "wompi" ? "Wompi" : "WhatsApp"}
          </span>
        )}
        <OrderStatusBadge status={order.status} />
        {order.tracking_number && (
          <span className="hidden font-mono text-xs text-muted-foreground md:inline">
            {order.tracking_number}
          </span>
        )}
        <Button variant="outline" size="sm" className="border-2 border-foreground font-bold uppercase" onClick={() => setExpanded(!expanded)}>
          {expanded ? "Ocultar" : "Gestionar"}
        </Button>
      </div>

      {/* Detalle expandible */}
      {expanded && (
        <div className="border-t-2 border-dashed border-foreground/30 bg-muted/30 px-4 py-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="flex flex-col gap-3">
              <h4 className="font-display text-base uppercase">Ítems</h4>
              <ul className="divide-y divide-foreground/20 border-2 border-foreground bg-background">
                {order.items.map((it) => (
                  <li key={it.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    <span>
                      {it.quantity} × {it.coffee_name}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {formatPrice(it.subtotal_cents, order.currency)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="text-sm">
                <h4 className="font-display text-base uppercase">Dirección de envío</h4>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {order.shipping_street}, {order.shipping_city},{" "}
                  {order.shipping_department}, {order.shipping_country}
                </p>
              </div>
            </div>

            <form onSubmit={handleApply} className="flex flex-col gap-3 self-start border-2 border-foreground bg-background p-4 shadow-hard-sm">
              <h4 className="font-display text-base uppercase">Cambiar estado</h4>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`order-status-${order.id}`}>Nuevo estado</Label>
                <select
                  id={`order-status-${order.id}`}
                  className={selectClasses}
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as OrderStatus)}
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`order-tracking-${order.id}`}>
                  Tracking number {newStatus === "shipped" ? "(recomendado)" : "(opcional)"}
                </Label>
                <Input
                  id={`order-tracking-${order.id}`}
                  value={tracking}
                  onChange={(e) => setTracking(e.target.value)}
                  placeholder="Ej. SERVIENTREGA-987654"
                />
              </div>

              {feedback && (
                <p aria-live="polite" className="text-sm font-medium text-muted-foreground">
                  {feedback}
                </p>
              )}
              {errorMessage && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {errorMessage}
                </p>
              )}

              <div className="flex items-center gap-3">
                <Button
                  type="submit"
                  disabled={!statusChanged || updateStatus.isPending}
                  className="border-2 border-foreground bg-zine-green font-bold text-white uppercase shadow-hard-sm transition-all hover:bg-zine-orange hover:shadow-none motion-safe:hover:translate-x-[1px] motion-safe:hover:translate-y-[1px]"
                >
                  {updateStatus.isPending ? "Guardando…" : "Guardar estado"}
                </Button>
                <span className="text-xs text-muted-foreground">
                  Estado actual: {STATUS_LABELS[order.status]}
                </span>
              </div>

              {(isPendingPayment || isCancellable) && (
                <div className="flex flex-wrap items-center gap-2 border-t-2 border-dashed border-foreground/30 pt-3">
                  {isPendingPayment && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleMarkPaid}
                      disabled={markPaid.isPending || cancelOrder.isPending}
                      className="border-2 border-foreground bg-zine-green font-bold text-white uppercase shadow-hard-sm transition-all hover:bg-zine-orange hover:shadow-none motion-safe:hover:translate-x-[1px] motion-safe:hover:translate-y-[1px]"
                    >
                      {markPaid.isPending ? "Marcando…" : "Marcar pagada"}
                    </Button>
                  )}
                  {isCancellable && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleCancel}
                      disabled={markPaid.isPending || cancelOrder.isPending}
                      className="border-2 border-foreground bg-zine-red font-bold text-white uppercase shadow-hard-sm transition-all hover:shadow-none motion-safe:hover:translate-x-[1px] motion-safe:hover:translate-y-[1px]"
                    >
                      {cancelOrder.isPending ? "Cancelando…" : "Cancelar pedido"}
                    </Button>
                  )}
                </div>
              )}

              {/* Limpieza: hard-delete de la orden (datos de prueba). Dos
                  pasos inline, como el resto del panel; al borrar, la fila
                  desaparece al invalidar la lista. */}
              <div className="flex flex-wrap items-center gap-2 border-t-2 border-dashed border-foreground/30 pt-3">
                {confirmDelete ? (
                  <>
                    <p className="text-sm font-medium">
                      ¿Eliminar la orden? Desaparece del panel y de la DB.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      disabled={deleteOrder.isPending}
                      onClick={() => deleteOrder.mutate(order.id)}
                      className="border-2 border-foreground bg-zine-red font-bold text-white uppercase shadow-hard-sm transition-all hover:shadow-none motion-safe:hover:translate-x-[1px] motion-safe:hover:translate-y-[1px]"
                    >
                      {deleteOrder.isPending ? "Eliminando…" : "Sí, eliminar"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Volver
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-destructive hover:bg-destructive/10"
                    onClick={() => setConfirmDelete(true)}
                  >
                    Eliminar orden
                  </Button>
                )}
                {deleteOrder.isError && (
                  <p role="alert" className="text-sm font-medium text-destructive">
                    No se pudo eliminar la orden.
                  </p>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </li>
  );
}
