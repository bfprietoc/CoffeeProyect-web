"use client";

import { useSession } from "@/lib/auth/use-session";
import { useMe } from "@/lib/query/cart";
import { Button } from "@/components/ui/button";
import { DoodleLink } from "@/components/ui/doodle-link";
import { CartButton } from "@/components/cart/cart-button";

/** Acciones del header: carrito + (invitado | usuario logueado). */
export function HeaderActions() {
  const { isAuthenticated, logout } = useSession();
  const me = useMe();

  return (
    <>
      <CartButton />
      {isAuthenticated ? (
        <div className="flex items-center gap-2 sm:gap-3">
          <DoodleLink href="/account" tone="yellow" tilt={1}>
            Mi cuenta
          </DoodleLink>
          <DoodleLink href="/orders" tone="green" tilt={-1} className="hidden sm:inline-flex">
            Mis pedidos
          </DoodleLink>
          <span className="hidden text-sm text-muted-foreground lg:inline">
            Hola, {me.data?.name ?? "…"}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={logout}
            className="border-2 border-foreground font-bold uppercase"
          >
            Salir
          </Button>
        </div>
      ) : (
        <DoodleLink href="/login" tone="ink" tilt={1}>
          Ingresar
        </DoodleLink>
      )}
    </>
  );
}