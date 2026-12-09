import Link from "next/link";
import { HeaderActions } from "@/components/layout/header-actions";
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
          misma cantidad (240); decorativo, no interactivo. Opacidad
          reducida frente a la demo (1.0) porque aquí cubre toda la página
          y no solo el hero — legibilidad del texto. */}
      <BeanField count={240} roast={0.5} opacity={0.5} />

      <header className="sticky top-0 z-10 border-b-[2.5px] border-foreground bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
          <Link
            href="/"
            className="whitespace-nowrap border-[2.5px] border-foreground bg-primary px-3 py-1.5 font-display text-sm tracking-wide text-primary-foreground uppercase shadow-hard-sm transition-transform hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
          >
            ☕ <span className="hidden sm:inline">CoffeeProyect</span>
          </Link>
          <nav className="flex items-center gap-1">
            <Link
              href="/coffees"
              className="whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-bold text-foreground uppercase transition-colors hover:bg-accent"
            >
              Catálogo
            </Link>
            <HeaderActions />
          </nav>
        </div>
      </header>

      <main id="contenido" className="relative z-[1] flex-1">
        {children}
      </main>

      <footer className="relative z-[1] border-t-[2.5px] border-foreground bg-background py-8">
        <div className="mx-auto grid w-full max-w-6xl gap-4 px-4 text-xs font-bold uppercase sm:grid-cols-3">
          <span>© 2026 CoffeeProyect</span>
          <span className="text-muted-foreground">
            Cafés de especialidad, directo de la finca
          </span>
          <span className="font-mono font-normal normal-case sm:text-right">
            Bogotá — Colombia
          </span>
        </div>
      </footer>
    </>
  );
}