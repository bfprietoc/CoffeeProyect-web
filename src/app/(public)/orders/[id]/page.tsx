"use client";

import { Suspense, use, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ApiError } from "@/lib/api/client";
import { useMounted } from "@/lib/hooks/use-mounted";
import { useSearchParams } from "next/navigation";
import { formatPrice } from "@/lib/format";
import type { Order } from "@/lib/types";
import { useIsAuthenticated, useOrder } from "@/lib/query/orders";
import { buildWhatsAppSupportLink, whatsappConfigured } from "@/lib/whatsapp";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { PaymentBadge } from "@/components/orders/payment-badge";
import { PaymentSection } from "@/components/orders/payment-section";
import { ManualPaymentSection } from "@/components/orders/manual-payment-section";
import { CancelOrderButton } from "@/components/orders/cancel-order-button";
import { LoginPrompt } from "@/components/layout/login-prompt";
import { Button } from "@/components/ui/button";

const dateFmt = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
});

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  // Next 16 + Cache Components: `use(params)` suspende durante el prerender
  // (blocking-prerender-dynamic); el fallback de Suspense es lo que viaja en
  // el shell estático y el contenido se streamea después.
  return (
    <Suspense fallback={<OrderDetailSkeleton />}>
      <OrderDetailFromParams params={params} />
    </Suspense>
  );
}

function OrderDetailFromParams({ params }: { params: Promise<{ id: string }> }) {
  // Next 16: en client components `params` llega como Promise.
  const { id } = use(params);
  return <OrderDetail id={id} />;
}

function OrderDetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10" aria-busy>
      <div className="h-8 w-40 animate-pulse border-[2.5px] border-foreground/30 bg-muted" />
      <div className="mt-6 h-40 animate-pulse border-[2.5px] border-foreground/30 bg-muted" />
    </div>
  );
}

function OrderDetail({ id }: { id: string }) {
  const mounted = useMounted();
  const authed = useIsAuthenticated();
  const order = useOrder(id);
  const searchParams = useSearchParams();

  // Wompi redirige al volver del portal con ?payment=1 — el estado real
  // del pago lo pone el webhook; aquí solo refetcheamos para verlo.
  const justPaid = searchParams.get("payment") === "1";
  useEffect(() => {
    if (justPaid) void order.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [justPaid]);

  if (!mounted) return <OrderDetailSkeleton />;

  if (!authed) return <LoginPrompt next={`/orders/${id}`} />;

  if (order.isPending) return <OrderDetailSkeleton />;

  if (order.isError) {
    const notFound = order.error instanceof ApiError && order.error.status === 404;
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <div className="mt-6 border-[2.5px] border-foreground bg-card p-10 text-center shadow-hard">
          <p className="font-medium">
            {notFound ? "Pedido no encontrado." : "No se pudo cargar el pedido."}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {notFound
              ? "Puede que no exista o no sea tuyo."
              : "Revisa tu conexión e intenta de nuevo."}
          </p>
          <div className="mt-4 flex justify-center gap-3">
            {notFound ? (
              <Link href="/orders">
                <Button variant="outline">Ver mis pedidos</Button>
              </Link>
            ) : (
              <Button variant="outline" onClick={() => order.refetch()}>
                Reintentar
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const o: Order = order.data;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <Link
        href="/orders"
        className="font-mono text-xs tracking-wider text-muted-foreground uppercase transition-colors hover:text-foreground"
      >
        ← Mis pedidos
      </Link>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl uppercase md:text-4xl">Pedido {o.id.slice(0, 8)}</h1>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {dateFmt.format(new Date(o.created_at))}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PaymentBadge status={o.payment_status} />
          <OrderStatusBadge status={o.status} />
        </div>
      </div>

      <section className="relative mt-6 overflow-hidden border-[2.5px] border-foreground bg-card p-4 shadow-hard-sm">
        {/* Marca de agua del sello (mockup 46): tinta desvanecida detrás del resumen */}
        <Image
          src="/brand/mark.png"
          alt=""
          width={260}
          height={296}
          aria-hidden
          className="pointer-events-none absolute -right-10 -bottom-16 -rotate-6 opacity-10"
        />
        {/* Sello del tostador: se estampa sobre la orden */}
        <div
          data-testid="order-stamp"
          className="absolute top-4 right-4 flex h-28 w-28 -rotate-12 flex-col items-center justify-center gap-0.5 rounded-full border-[3px] border-zine-green font-mono text-zine-green uppercase"
        >
          <span aria-hidden className="absolute inset-1.5 rounded-full border border-zine-green" />
          <Image
            src="/brand/mark.png"
            alt=""
            width={34}
            height={39}
            className="opacity-85 [filter:grayscale(1)_brightness(0.55)_sepia(0.2)]"
          />
          <span className="text-[9px] font-bold tracking-[0.16em]">Sellado</span>
          <span className="text-[7.5px] tracking-[0.1em]">listo para tostar</span>
        </div>
        <h2 className="font-display text-2xl uppercase">Ítems</h2>
        <ul className="mt-3 divide-y">
          {o.items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{item.coffee_name}</p>
                <p className="text-sm text-muted-foreground">
                  {item.quantity} × {formatPrice(item.unit_price_cents, o.currency)}
                </p>
              </div>
              <span className="font-medium tabular-nums">
                {formatPrice(item.subtotal_cents, o.currency)}
              </span>
            </li>
          ))}
        </ul>
        {o.grind_note ? (
          <p
            data-testid="order-grind-note"
            className="mt-3 border-[2.5px] border-foreground/30 bg-muted/40 p-2 text-sm"
          >
            <span className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
              Molienda: 
            </span>
            {o.grind_note}
          </p>
        ) : null}
        <div className="mt-3 flex flex-col gap-1.5 border-t-2 border-dashed border-foreground/30 pt-3">
          {o.gateway_fee_cents ? (
            <>
              <div className="flex items-center justify-between">
                <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase">Subtotal (catálogo)</p>
                <p className="tabular-nums">
                  {formatPrice(o.total_cents - o.gateway_fee_cents, o.currency)}
                </p>
              </div>
              <div className="flex items-center justify-between">
                <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase">Recargo de pasarela</p>
                <p data-testid="order-gateway-fee" className="tabular-nums">
                  +{formatPrice(o.gateway_fee_cents, o.currency)}
                </p>
              </div>
            </>
          ) : null}
          <div className="flex items-center justify-between">
            <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase">Total</p>
            <p data-testid="order-total" className="font-display text-2xl tabular-nums">
              {formatPrice(o.total_cents, o.currency)}
            </p>
          </div>
        </div>
      </section>

      <section className="mt-4 border-[2.5px] border-foreground bg-card p-4 shadow-hard-sm">
        <h2 className="font-display text-2xl uppercase">Dirección de envío</h2>
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          {o.shipping_street}, {o.shipping_city}, {o.shipping_department} · {o.shipping_country}
        </p>
      </section>

      {o.tracking_number && (
        <section className="mt-4 border-[2.5px] border-foreground bg-card p-4 shadow-hard-sm">
          <h2 className="font-display text-2xl uppercase">Envío</h2>
          <p className="mt-2 font-mono text-sm tabular-nums">Guía: {o.tracking_number}</p>
        </section>
      )}

      <div className="mt-6">
        <CancelOrderButton orderId={o.id} status={o.status} />
      </div>

      {/* Canal wompi → sección de pago Wompi; canal manual (o legacy sin
          canal) → tarjeta de contacto por WhatsApp. Cada una se autodestruye
          si no aplica (pagado, cancelado, sin configurar). */}
      {o.payment_channel === "wompi" ? (
        <PaymentSection order={o} />
      ) : (
        <ManualPaymentSection order={o} />
      )}

      {whatsappConfigured() ? (
        <p className="mt-6 text-sm text-muted-foreground">
          ¿Dudas con tu pedido o con el café?{" "}
          <a
            href={buildWhatsAppSupportLink(o.id)}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="whatsapp-support-link"
            className="font-bold text-foreground underline decoration-2 underline-offset-2"
          >
            Habla con el tostador por WhatsApp
          </a>
        </p>
      ) : null}
    </div>
  );
}
