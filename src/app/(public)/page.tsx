import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";
import { CoffeeCard } from "@/components/catalog/coffee-card";
import { buttonVariants } from "@/components/ui/button";
import { Marquee } from "@/components/ui/marquee";
import { HandNote } from "@/components/ui/hand-note";
import { RoastCurve } from "@/components/mural/roast-curve";
import { getFeaturedCoffees } from "@/lib/server/coffees";

export default async function HomePage() {
  const featured = await getFeaturedCoffees(6);

  return (
    <div className="mx-auto w-full max-w-6xl px-4">
      {/* Hero mural: título + caja de la curva de tueste (demo 12) a la derecha */}
      <section className="relative grid gap-10 py-16 md:grid-cols-[1fr_minmax(380px,540px)] md:py-24">
        {/* Sticker del sello de la casa (mockup 46): el mark inclinado sobre la curva */}
        <div
          aria-hidden
          className="absolute -top-4 right-0 hidden w-36 -rotate-6 border-[2.5px] border-foreground bg-card p-3 shadow-hard-sm md:block"
        >
          <Image src="/brand/mark.png" alt="" width={120} height={136} className="w-full" />
          <p className="mt-2 text-center font-mono text-[9px] tracking-[0.18em] uppercase">
            el sello de la casa
          </p>
        </div>
        <div className="md:self-center">
          <p className="font-mono text-xs tracking-[0.3em] text-zine-orange uppercase">
            <Image
              src="/brand/mark.png"
              alt=""
              width={14}
              height={16}
              className="mr-1 inline-block align-[-2px]"
            />{" "}
            Café colombiano · tostado bajo pedido
          </p>
          <h1 className="mt-4 max-w-[16ch] font-display text-5xl leading-[0.95] tracking-tight uppercase md:text-7xl lg:text-[5.5rem]">
            {/* Lockup de marca: el sello inline con el wordmark, escalando con el título */}
            <span className="inline-flex items-center gap-[0.18em]">
              <Image
                src="/brand/mark.png"
                alt=""
                width={90}
                height={102}
                priority
                className="h-[0.82em] w-auto shrink-0 -rotate-3"
              />
              <span className="inline-block -rotate-1 bg-zine-pink px-3 text-white [-webkit-text-stroke:2.5px_var(--foreground)] [text-shadow:5px_5px_0_var(--foreground)]">
                Beardtisan
              </span>
            </span>
            <br />
            {/* Sufijo de marca en inglés (categoría del rubro); el copy de venta sigue en español */}
            <span className="mt-[0.14em] inline-block -rotate-1 bg-zine-yellow px-2 py-[0.1em] font-mono text-[0.24em] font-bold tracking-[0.3em] text-foreground uppercase shadow-hard-sm">
              Coffee Roasters
            </span>
          </h1>
          <HandNote className="mt-6">← lotes reales, stock de verdad</HandNote>
          <p className="mt-4 max-w-[46ch] border-[2.5px] border-foreground bg-card p-4 text-base font-medium shadow-hard-sm">
            Orígenes colombianos con trazabilidad completa: finca, proceso y
            notas de cata en cada bolsa. Tostamos bajo pedido para que lo
            pruebes en su mejor momento.
          </p>
          <Link
            href="/coffees"
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-8 h-12 border-[2.5px] border-foreground bg-zine-green px-8 font-bold text-white uppercase shadow-hard-sm hover:bg-zine-orange hover:shadow-none motion-safe:hover:translate-x-[2px] motion-safe:hover:translate-y-[2px]",
            )}
          >
            Ver catálogo →
          </Link>
        </div>

        {/* Celda que se estira a toda la fila: dentro, la curva puede
            quedarse fija (sticky) mientras se recorre la página */}
        <div className="md:self-stretch">
          <RoastCurve className="motion-safe:md:rotate-1" />
        </div>
      </section>

      {/* Marquesina de la casa */}
      <Marquee className="-mx-4">
        {["Beardtisan", "★", "Tostadores de café de especialidad", "★", "Tostado bajo pedido", "★", "Pago PSE", "★", "Envíos a toda Colombia", "★"].map(
          (t, i) => (
            <span
              key={i}
              className={
                i % 2 === 1 ? "mx-6 text-zine-yellow" : "mx-6"
              }
            >
              {t}
            </span>
          ),
        )}
      </Marquee>

      {/* Recordatorio de molienda (GRIND_NOTE_PLAN): sticker bajo el hero */}
      <section className="pb-2">
        <div className="border-[2.5px] border-foreground bg-zine-yellow/25 p-4 shadow-hard-sm">
          <p className="font-display text-xl uppercase">¿En grano o molido?</p>
          <p className="mt-1 text-sm">
            Al pagar dinos tu método de preparación y te ajustamos la molienda.{" "}
            <Link href="/checkout" className="font-bold underline">
              Ir al checkout →
            </Link>
          </p>
        </div>
      </section>

      {/* Lotes destacados */}
      <section className="py-14">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-3xl uppercase">Nuestros cafés</h2>
          <Link
            href="/coffees"
            className="font-mono text-xs tracking-widest text-muted-foreground uppercase transition-colors hover:text-foreground"
          >
            Ver todos →
          </Link>
        </div>

        {featured.length === 0 ? (
          <p className="mt-6 border-[2.5px] border-foreground bg-card p-6 text-center text-muted-foreground shadow-hard-sm">
            Estamos preparando el próximo lote. Vuelve pronto.
          </p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((coffee, i) => (
              <CoffeeCard
                key={coffee.id}
                coffee={coffee}
                tilt={i % 3 === 0 ? -1 : i % 3 === 1 ? 1 : 0}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}