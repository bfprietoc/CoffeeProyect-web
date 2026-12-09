"use client";

import { useEffect } from "react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Error boundary de /coffees: la API caída o una respuesta inválida no
 * deben tumbar la página con un stack trace. */
export default function CoffeesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // En producción el digest referencia el error completo en los logs del server.
    console.error("Error cargando el catálogo:", error.digest ?? error);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl uppercase">Catálogo</h1>
      <div className="mt-10 border-[2.5px] border-foreground bg-card p-10 text-center shadow-hard">
        <p className="font-display text-xl uppercase">No pudimos cargar el catálogo.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          El servidor no responde o devolvió una respuesta inesperada.
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <Button onClick={reset}>Reintentar</Button>
          <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "border-2 border-foreground font-bold uppercase")}>
            Ir a la portada
          </Link>
        </div>
      </div>
    </div>
  );
}
