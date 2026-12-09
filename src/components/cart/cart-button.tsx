"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/lib/query/cart";

/** Botón de carrito en el header con contador de unidades. */
export function CartButton() {
  const { data } = useCart();
  const count = data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <Link
      href="/cart"
      aria-label={`Carrito, ${count} ${count === 1 ? "artículo" : "artículos"}`}
      className="relative inline-flex items-center border-[2.5px] border-foreground bg-primary p-2 text-primary-foreground shadow-[3px_3px_0_var(--zine-pink)] transition-all motion-safe:hover:translate-x-[2px] motion-safe:hover:translate-y-[2px] motion-safe:hover:shadow-[1.5px_1.5px_0_var(--zine-pink)]"
    >
      <ShoppingCart className="size-4" aria-hidden />
      {count > 0 && (
        <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-foreground bg-zine-pink px-1 font-mono text-[10px] font-bold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
