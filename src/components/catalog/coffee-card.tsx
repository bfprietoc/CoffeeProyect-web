import Link from "next/link";
import { formatPrice, processLabel, roastLabel } from "@/lib/format";
import type { Coffee } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Sticker } from "@/components/ui/sticker";
import { Tape } from "@/components/ui/tape";
import { QuickAddButton } from "./quick-add-button";

/**
 * Tarjeta del listado estilo ficha mural (demo 43): borde ink, sombra dura,
 * tilt alterno. El título enlaza a la ficha y el botón agrega al carrito sin
 * navegar. (Antes toda la tarjeta era un solo <Link>; un botón dentro de
 * link es HTML inválido, así que el link se limitó al título.)
 */
export function CoffeeCard({
  coffee,
  tilt = 0,
}: {
  coffee: Coffee;
  /** Rotación alterna del card (-1 | 0 | 1); solo aplica en md+. */
  tilt?: -1 | 0 | 1;
}) {
  const notes = coffee.tasting_notes.slice(0, 3);
  const lowStock = coffee.available && coffee.stock_bags <= 8;

  return (
    <article
      className={`relative flex h-full flex-col border-[2.5px] border-foreground bg-card shadow-hard transition-transform duration-150 motion-safe:hover:-translate-y-[3px] motion-safe:md:hover:rotate-0 ${
        tilt === -1 ? "md:-rotate-[0.8deg]" : tilt === 1 ? "md:rotate-[0.7deg]" : ""
      }`}
    >
      {!coffee.available ? (
        <Sticker tone="red">Agotado</Sticker>
      ) : lowStock ? (
        <Sticker tone="pink">¡Quedan {coffee.stock_bags}!</Sticker>
      ) : null}

      <div className="border-b-2 border-dashed border-foreground/30 px-5 pt-5 pb-3">
        <h3 className="line-clamp-1 font-display text-xl leading-tight uppercase">
          <Link
            href={`/coffees/${coffee.id}`}
            className="transition-colors hover:text-zine-orange"
          >
            {coffee.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-1 font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
          {coffee.farm.name} · {coffee.farm.region}, {coffee.farm.country}
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-3 px-5 py-4">
        <div className="flex flex-wrap gap-2.5">
          <span className="relative">
            <Tape className="-top-2 h-3.5 w-11" />
            <Badge variant="secondary" className="border border-foreground/40 font-mono text-[10px] uppercase">
              {processLabel(coffee.process)}
            </Badge>
          </span>
          <span className="relative">
            <Tape className="-top-2 h-3.5 w-11" />
            <Badge variant="secondary" className="border border-foreground/40 font-mono text-[10px] uppercase">
              {roastLabel(coffee.roast_level)}
            </Badge>
          </span>
        </div>
        {notes.length > 0 && (
          <p className="text-sm italic">« {notes.join(" · ")} »</p>
        )}
      </div>

      <div className="flex items-center justify-between border-t-2 border-dashed border-foreground/30 px-5 py-3">
        <span className="text-sm">
          <span className="font-display text-xl tabular-nums">
            {formatPrice(coffee.price_cents, coffee.currency)}
          </span>{" "}
          <span className="font-mono text-xs text-muted-foreground">
            / {coffee.bag_size_grams} g
          </span>
        </span>
        <QuickAddButton coffeeId={coffee.id} disabled={!coffee.available} />
      </div>
    </article>
  );
}