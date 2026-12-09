import Link from "next/link";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import { HandNote } from "@/components/ui/hand-note";

export default function GlobalNotFound() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-20">
      <div className="relative border-[2.5px] border-foreground bg-card p-10 text-center shadow-hard md:-rotate-1">
        <div
          aria-hidden
          className="absolute -top-6 -right-6 flex size-20 rotate-12 items-center justify-center rounded-full border-[2.5px] border-foreground bg-zine-red font-display text-xs text-white uppercase"
        >
          404
        </div>
        <p className="font-display text-3xl uppercase">Página no encontrada</p>
        <HandNote className="mt-2">se perdió entre los granos…</HandNote>
        <p className="mt-2 text-sm text-muted-foreground">
          La ruta que buscas no existe.
        </p>
        <Link
          href="/"
          className={cn(
            buttonVariants(),
            "mt-5 border-[2.5px] border-foreground bg-zine-green font-bold text-white uppercase shadow-hard-sm transition-all hover:bg-zine-orange hover:shadow-none",
          )}
        >
          Ir a la portada
        </Link>
      </div>
    </div>
  );
}