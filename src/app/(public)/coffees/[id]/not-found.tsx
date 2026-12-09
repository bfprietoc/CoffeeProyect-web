import Link from "next/link";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";

export default function CoffeeNotFound() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10">
      <div className="mt-10 border-[2.5px] border-foreground bg-card p-10 text-center shadow-hard">
        <p className="font-display text-2xl uppercase">Café no encontrado</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Este café no existe o ya no está en el catálogo.
        </p>
        <Link
          href="/coffees"
          className={cn(
            buttonVariants(),
            "mt-4 border-[2.5px] border-foreground bg-zine-green font-bold text-white uppercase shadow-hard-sm transition-all hover:bg-zine-orange hover:shadow-none",
          )}
        >
          Ver catálogo
        </Link>
      </div>
    </div>
  );
}
