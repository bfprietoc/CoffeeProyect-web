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
      className="relative rounded-md border-2 border-transparent p-2 text-foreground transition-colors hover:border-foreground hover:bg-accent"
    >
      <ShoppingCart className="size-5" aria-hidden />
      {count > 0 && (
        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-foreground bg-zine-pink px-1 font-mono text-[10px] font-bold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
