import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatPrice, processLabel, roastLabel } from "@/lib/format";
import { getCoffeeByIdOrNull } from "@/lib/server/coffees";
import { Badge } from "@/components/ui/badge";
import { Tape } from "@/components/ui/tape";
import { AddToCart } from "@/components/cart/add-to-cart";
import { StockBadge } from "@/components/catalog/stock-badge";
import { WaitlistForm } from "@/components/catalog/waitlist-form";

async function CoffeeDetail({
  params,
}: Pick<PageProps<"/coffees/[id]">, "params">) {
  const { id } = await params;

  const coffee = await getCoffeeByIdOrNull(id);
  if (!coffee) notFound();
  // Nota: con Cache Components (PPR) el shell se envía antes de que corra
  // notFound(), así que una ficha inexistente responde 200 con la UI de
  // not-found streaméada ("soft 404", comportamiento documentado en
  // loading.md → Status codes). Los IDs son UUIDs no adivinables, así que no
  // hay valor de SEO en el status; si algún día se necesita un 404 real,
  // la opción documentada es una check rápida en proxy.ts.

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10">
      <Link
        href="/coffees"
        className="font-mono text-xs tracking-wider text-muted-foreground uppercase transition-colors hover:text-foreground"
      >
        ← Volver al catálogo
      </Link>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl leading-tight uppercase md:text-5xl">
            {coffee.name}
          </h1>
          <p className="mt-2 font-mono text-xs tracking-wider text-muted-foreground uppercase">
            {coffee.farm.name} · {coffee.farm.region}, {coffee.farm.country}
          </p>
        </div>
        <StockBadge available={coffee.available} stockBags={coffee.stock_bags} />
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <section>
            <h2 className="font-display text-2xl uppercase">Notas de cata</h2>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {coffee.tasting_notes.map((note) => (
                <span key={note} className="relative">
                  <Tape className="-top-2 h-3.5 w-11" />
                  <Badge
                    variant="secondary"
                    className="border-2 border-foreground font-mono text-[10px] uppercase"
                  >
                    {note}
                  </Badge>
                </span>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-display text-2xl uppercase">Descripción</h2>
            <p className="mt-3 border-[2.5px] border-foreground bg-card p-5 leading-relaxed shadow-hard-sm">
              {coffee.description}
            </p>
          </section>
        </div>

        <aside className="h-fit border-[2.5px] border-foreground bg-card p-5 shadow-hard">
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                Productor
              </dt>
              <dd className="mt-0.5 font-bold">{coffee.producer.name}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                Proceso
              </dt>
              <dd className="mt-0.5 font-bold">
                {processLabel(coffee.process)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                Tostado
              </dt>
              <dd className="mt-0.5 font-bold">
                {roastLabel(coffee.roast_level)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                Bolsa
              </dt>
              <dd className="mt-0.5 font-bold">{coffee.bag_size_grams} g</dd>
            </div>
          </dl>

          <div className="mt-4 border-t-2 border-dashed border-foreground/30 pt-4">
            <p className="font-display text-3xl tabular-nums">
              {formatPrice(coffee.price_cents, coffee.currency)}
            </p>
            {coffee.available ? (
              <AddToCart coffeeId={coffee.id} coffeeName={coffee.name} />
            ) : (
              <div className="mt-3">
                <WaitlistForm coffeeId={coffee.id} coffeeName={coffee.name} />
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function CoffeeDetailPage(props: PageProps<"/coffees/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <CoffeeDetail params={props.params} />
    </Suspense>
  );
}

/**
 * SEO: título, descripción y openGraph por café. Sin `og:image`: el schema
 * del backend no tiene campo de imagen (limitación documentada; un og:image
 * genérico de marca sería un follow-up).
 */
export async function generateMetadata(
  props: PageProps<"/coffees/[id]">,
): Promise<Metadata> {
  const { id } = await props.params;
  try {
    const coffee = await getCoffeeByIdOrNull(id);
    if (!coffee) return {}; // 404: metadata por defecto del layout.
    return {
      title: coffee.name,
      description: coffee.description,
      openGraph: {
        title: `${coffee.name} — ${coffee.farm.name}, ${coffee.farm.country}`,
        description: coffee.description,
        type: "website",
      },
    };
  } catch {
    // API caída: se queda con la metadata por defecto del layout.
    return {};
  }
}

function DetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10" aria-hidden>
      <div className="h-4 w-32 animate-pulse rounded bg-muted" />
      <div className="mt-4 h-9 w-2/3 animate-pulse border-[2.5px] border-foreground/30 bg-muted" />
      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <div className="h-24 animate-pulse border-[2.5px] border-foreground/30 bg-muted" />
          <div className="h-32 animate-pulse border-[2.5px] border-foreground/30 bg-muted" />
        </div>
        <div className="h-64 animate-pulse border-[2.5px] border-foreground/30 bg-muted" />
      </div>
    </div>
  );
}
