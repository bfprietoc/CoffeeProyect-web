"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import { useCart } from "@/lib/query/cart";
import { useAddresses, useIsAuthenticated } from "@/lib/query/orders";
import { GrindNoteCard } from "@/components/checkout/grind-note-card";
import { useCheckoutValidation, usePlaceOrder } from "@/lib/query/checkout";
import { AddressSelector } from "@/components/checkout/address-selector";
import { ValidationSummary } from "@/components/checkout/validation-summary";
import { LoginPrompt } from "@/components/layout/login-prompt";
import { Button } from "@/components/ui/button";
import { paymentsEnabled } from "@/lib/payments";
import { whatsappConfigured } from "@/lib/whatsapp";
import type { PaymentChannel } from "@/lib/types";

/** Opciones de pago disponibles según la configuración del build. */
function availableChannels(): { id: PaymentChannel; label: string; hint: string }[] {
  const channels: { id: PaymentChannel; label: string; hint: string }[] = [];
  if (paymentsEnabled()) {
    channels.push({
      id: "wompi",
      label: "Pagar ahora",
      hint: "Tarjeta, PSE o Nequi vía Wompi — incluye recargo de pasarela",
    });
  }
  if (whatsappConfigured()) {
    channels.push({
      id: "manual_whatsapp",
      label: "Hablar con el tostador",
      hint: "Transferencia, Nequi o Bre-B directo — sin recargo (24 h de margen)",
    });
  }
  return channels;
}

/** Mapea los errores de POST /orders a mensajes accionables (ver checkout_handler.go). */
function placeOrderErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 422 && err.code === "UNAVAILABLE")
      return "Algunos productos no tienen stock suficiente. Revisa tu carrito e intenta de nuevo.";
    if (err.status === 404) return "La dirección seleccionada ya no existe. Elige otra.";
    if (err.status === 400) return "No se pudo crear el pedido: verifica tu carrito y la dirección.";
    return err.message;
  }
  return "No se pudo crear el pedido. Intenta de nuevo.";
}

export default function CheckoutPage() {
  const authed = useIsAuthenticated();
  const cart = useCart();

  // Orden de gates: SSR y primer render = skeleton (cart pending); luego
  // invitado → login; error/vacío del carrito; y recién el flujo.
  if (cart.isPending) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10" aria-busy>
        <h1 className="font-display text-4xl uppercase">Checkout</h1>
        <div className="mt-6 space-y-3">
          <div className="h-24 animate-pulse border-[2.5px] border-foreground/30 bg-muted" />
          <div className="h-32 animate-pulse border-[2.5px] border-foreground/30 bg-muted" />
        </div>
      </div>
    );
  }

  if (!authed) return <LoginPrompt next="/checkout" />;

  if (cart.isError) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="font-display text-4xl uppercase">Checkout</h1>
        <div className="mt-6 border-[2.5px] border-foreground bg-card p-6 text-center shadow-hard">
          <p className="text-muted-foreground">No se pudo cargar tu carrito.</p>
          <Button variant="outline" className="mt-3" onClick={() => cart.refetch()}>
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  if (cart.data.items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="font-display text-4xl uppercase">Checkout</h1>
        <div className="mt-6 border-[2.5px] border-foreground bg-card p-10 text-center shadow-hard">
          <p className="text-muted-foreground">Tu carrito está vacío.</p>
          <Link href="/coffees" className="mt-3 inline-block">
            <Button className="border-[2.5px] border-foreground bg-zine-green font-bold text-white uppercase shadow-hard-sm transition-all hover:bg-zine-orange hover:shadow-none motion-safe:hover:translate-x-[1px] motion-safe:hover:translate-y-[1px]">Ver catálogo</Button>
          </Link>
        </div>
      </div>
    );
  }

  return <CheckoutFlow />;
}

function CheckoutFlow() {
  const router = useRouter();
  const addresses = useAddresses();
  // Aquí ya hay sesión y carrito no vacío (gates de la página padre).
  const validation = useCheckoutValidation(true);
  const placeOrder = usePlaceOrder();

  // Selección explícita del usuario; si no hay (o la dirección ya no
  // existe), cae en la predeterminada y luego en la primera.
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const list = addresses.data ?? [];
  const effectiveSelectedId = list.some((a) => a.id === selectedAddressId)
    ? (selectedAddressId as string)
    : list.find((a) => a.is_default)?.id ?? list[0]?.id ?? null;

  const canConfirm =
    effectiveSelectedId !== null && validation.data?.can_checkout === true && !placeOrder.isPending;

  // Selector de canal de pago: solo si hay al menos una opción configurada.
  // Sin opciones, el comportamiento es el anterior (backend defaults a manual).
  const channels = availableChannels();
  const [channel, setChannel] = useState<PaymentChannel | null>(
    channels[0]?.id ?? null
  );

  // Nota de molienda compuesta por la tarjeta del checkout (GRIND_NOTE_PLAN).
  const [grindNote, setGrindNote] = useState("");

  function handleConfirm() {
    if (!effectiveSelectedId) return;
    placeOrder.mutate(
      {
        address_id: effectiveSelectedId,
        ...(channel ? { payment_channel: channel } : {}),
        ...(grindNote ? { grind_note: grindNote } : {}),
      },
      {
        onSuccess: (order) => router.push(`/orders/${order.id}`),
      }
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="font-display text-4xl uppercase">Checkout</h1>

      <div className="mt-6 flex flex-col gap-4">
        {addresses.isPending ? (
          <div className="h-24 animate-pulse border-[2.5px] border-foreground/30 bg-muted" />
        ) : addresses.isError ? (
          <div className="border-[2.5px] border-foreground bg-card p-4 text-center">
            <p className="text-sm text-muted-foreground">No se pudieron cargar tus direcciones.</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => addresses.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : (
          <AddressSelector
            addresses={list}
            selectedId={effectiveSelectedId}
            onSelect={setSelectedAddressId}
          />
        )}

        {validation.isPending ? (
          <div className="h-32 animate-pulse border-[2.5px] border-foreground/30 bg-muted" />
        ) : validation.isError ? (
          <div className="border-[2.5px] border-foreground bg-card p-4 text-center">
            <p className="text-sm text-muted-foreground">No se pudo verificar el stock.</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => validation.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : (
          <ValidationSummary
            result={validation.data}
            gatewayFeeCents={channel === "wompi" ? validation.data?.gateway_fee_cents ?? 0 : 0}
          />
        )}

        <GrindNoteCard onNoteChange={setGrindNote} />

        {placeOrder.isError && (
          <p role="alert" className="border-[2.5px] border-destructive bg-destructive/5 p-3 text-sm font-bold text-destructive">
            {placeOrderErrorMessage(placeOrder.error)}
          </p>
        )}

        {channels.length > 0 && (
          <fieldset data-testid="payment-channel-selector" className="border-[2.5px] border-foreground bg-card p-4 shadow-hard-sm">
            <legend className="px-1 font-display text-xl uppercase">¿Cómo quieres pagar?</legend>
            <div className="mt-2 flex flex-col gap-2">
              {channels.map((c) => (
                <label
                  key={c.id}
                  className={`flex cursor-pointer items-start gap-3 border-[2.5px] p-3 transition-colors ${
                    channel === c.id
                      ? "border-foreground bg-zine-green/10"
                      : "border-foreground/30 hover:border-foreground"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment-channel"
                    value={c.id}
                    checked={channel === c.id}
                    onChange={() => setChannel(c.id)}
                    className="mt-1 accent-zine-green"
                  />
                  <span>
                    <span className="block font-bold uppercase">{c.label}</span>
                    <span className="block text-sm text-muted-foreground">{c.hint}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-3 border-t-2 border-dashed border-foreground/30 pt-2 text-xs text-muted-foreground">
              El recargo cubre la comisión que Wompi cobra por procesar el pago
              con tarjeta, PSE o Nequi. Coordinando por WhatsApp o transfiriendo
              directo (Nequi/Bre-B) <strong>no hay recargo</strong>: pagas el
              precio de catálogo.
            </p>
          </fieldset>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/cart"
            className="font-mono text-xs tracking-wider text-muted-foreground uppercase transition-colors hover:text-foreground"
          >
            ← Volver al carrito
          </Link>
          <Button onClick={handleConfirm} disabled={!canConfirm} className="border-[2.5px] border-foreground bg-zine-green font-bold text-white uppercase shadow-hard-sm transition-all hover:bg-zine-orange hover:shadow-none motion-safe:hover:translate-x-[1px] motion-safe:hover:translate-y-[1px]">
            {placeOrder.isPending ? "Creando pedido…" : "Confirmar pedido"}
          </Button>
        </div>
      </div>
    </div>
  );
}
