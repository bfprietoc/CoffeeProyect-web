import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { HeaderActions } from "@/components/layout/header-actions";
import { WhatsappFloat } from "@/components/layout/whatsapp-float";
import { DoodleLink } from "@/components/ui/doodle-link";
import { BeanField } from "@/components/ui/bean-field";

/** Chrome de las rutas públicas: header con nav + footer + granos de fondo. */
export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:border-[2.5px] focus:border-foreground focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:font-bold focus:uppercase focus:shadow-hard-sm focus:ring-2 focus:ring-ring"
      >
        Saltar al contenido
      </a>

      {/* Fondo generativo de granos (demo 32): mismo color/tueste (0.5),
          misma cantidad (240), opacidad casi la de la demo (1.0) — se
          mantiene 0.85 solo para que el texto largo conserve contraste. */}
      <BeanField count={240} roast={0} opacity={0.85} />

      <header className="sticky top-0 z-10 border-b-[2.5px] border-foreground bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
          <Link
            href="/"
            className="whitespace-nowrap border-[2.5px] border-foreground bg-primary px-3 py-1.5 font-display text-sm tracking-wide text-primary-foreground uppercase shadow-hard-sm transition-transform hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
          >
            <Image
              src="/brand/mark.png"
              alt=""
              width={22}
              height={25}
              priority
              className="mr-2 inline-block align-[-5px] [filter:invert(1)_brightness(1.7)]"
            />
            <span className="hidden sm:inline">Beardtisan</span>
          </Link>
          <nav className="flex items-center gap-2 sm:gap-3">
            <DoodleLink href="/coffees" tone="yellow" tilt={-1}>
              Catálogo
            </DoodleLink>
            <HeaderActions />
          </nav>
        </div>
      </header>

      <main id="contenido" className="relative z-[1] flex-1">
        {children}
      </main>

      <footer className="relative z-[1] border-t-[2.5px] border-foreground bg-background py-8">
        <div className="mx-auto grid w-full max-w-6xl gap-4 px-4 text-xs font-bold uppercase sm:grid-cols-3">
          <span>
            © 2026 Beardtisan{" "}
            <Link href="/privacy" className="underline">
              Privacidad
            </Link>
          </span>
          <span className="text-muted-foreground">
            Cafés de especialidad, directo de la finca
          </span>
          <span className="font-mono font-normal normal-case sm:text-right">
            Bogotá — Colombia
          </span>
        </div>
      </footer>

      {/* usePathname es un hook dinámico: sin Suspense bloquea el
          prerender estático de las rutas (CLIENT_HOOK_DYNAMIC en Next 16). */}
      <Suspense fallback={null}>
        <WhatsappFloat />
      </Suspense>
    </>
  );
}