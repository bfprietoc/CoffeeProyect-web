"use client";

import { useEffect, useState } from "react";
import { useAddToCart } from "@/lib/query/cart";
import { Button } from "@/components/ui/button";

/**
 * Agregar rápido desde la tarjeta del catálogo (home + listado), sin
 * navegar a la ficha: stepper de cantidad −/n/+ y botón Agregar. El
 * tope superior es el stock disponible (o 20 si no se conoce), mismo
 * límite que la ficha de detalle. Mismo patrón de feedback transitorio
 * "Agregado ✓" que AddToCart (detalle).
 */
export function QuickAddButton({
  coffeeId,
  coffeeName = "café",
  disabled,
  maxStock,
}: {
  coffeeId: string;
  /** Para los aria-labels del stepper. */
  coffeeName?: string;
  disabled?: boolean;
  /** Stock disponible del lote (tope del stepper). */
  maxStock?: number;
}) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const add = useAddToCart();

  const max = maxStock && maxStock > 0 ? Math.min(maxStock, 20) : 20;

  // Feedback transitorio "Agregado ✓" tras éxito (con cleanup del timer).
  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 2000);
    return () => clearTimeout(timer);
  }, [added]);

  function handleAdd() {
    add.mutate(
      { coffee_id: coffeeId, quantity },
      {
        onSuccess: () => {
          setAdded(true);
          setQuantity(1);
        },
      },
    );
  }

  const stepButton =
    "px-2 text-sm font-bold text-foreground transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className="flex items-center gap-1.5">
      <div
        role="group"
        aria-label={`Cantidad de ${coffeeName}`}
        className="inline-flex items-center border-2 border-foreground bg-background"
      >
        <button
          type="button"
          aria-label={`Disminuir cantidad de ${coffeeName}`}
          className={stepButton}
          disabled={disabled || add.isPending || quantity <= 1}
          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
        >
          −
        </button>
        <span
          className="w-7 text-center font-mono text-sm font-bold tabular-nums"
          aria-live="polite"
        >
          {quantity}
        </span>
        <button
          type="button"
          aria-label={`Aumentar cantidad de ${coffeeName}`}
          className={stepButton}
          disabled={disabled || add.isPending || quantity >= max}
          onClick={() => setQuantity((q) => Math.min(max, q + 1))}
        >
          +
        </button>
      </div>
      <Button
        size="sm"
        onClick={handleAdd}
        disabled={disabled || add.isPending}
        className="border-2 border-foreground bg-zine-green font-bold text-white uppercase shadow-hard-sm transition-all hover:bg-zine-orange hover:shadow-none motion-safe:hover:translate-x-[1px] motion-safe:hover:translate-y-[1px]"
      >
        {added
          ? "Agregado ✓"
          : add.isPending
            ? "Agregando…"
            : disabled
              ? "Agotado"
              : "Agregar"}
      </Button>
    </div>
  );
}