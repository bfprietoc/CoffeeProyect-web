import Link from "next/link";
import { cn } from "cn";
import { Button, buttonVariants } from "@/components/ui/button";

interface PaginationProps {
  page: number;
  hasPrev: boolean;
  hasNext: boolean;
  /** Filtros activos que se conservan al cambiar de página. */
  filters: Record<string, string>;
}

const linkClasses =
  "border-2 border-foreground font-bold uppercase shadow-hard-sm transition-all hover:shadow-none motion-safe:hover:translate-x-[1px] motion-safe:hover:translate-y-[1px]";

/** Paginación del catálogo: el backend no devuelve total, así que `hasNext`
 * se infiere en la página (length === limit).
 *
 * Navegación con <Link> real + buttonVariants (no `Button render={<Link/>}`):
 * así el elemento conserva la semántica de link (role=link, navegación con
 * teclado) sin el warning de Base UI sobre `nativeButton`. */
export function Pagination({ page, hasPrev, hasNext, filters }: PaginationProps) {
  function hrefFor(target: number): string {
    const search = new URLSearchParams(filters);
    search.set("page", String(target));
    return `/coffees?${search.toString()}`;
  }

  return (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-4">
      {hasPrev ? (
        <Link
          href={hrefFor(page - 1)}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), linkClasses)}
        >
          ← Anterior
        </Link>
      ) : (
        <Button variant="outline" size="sm" className={linkClasses} disabled>
          ← Anterior
        </Button>
      )}
      <span className="font-mono text-xs tracking-wider uppercase">Página {page}</span>
      {hasNext ? (
        <Link
          href={hrefFor(page + 1)}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), linkClasses)}
        >
          Siguiente →
        </Link>
      ) : (
        <Button variant="outline" size="sm" className={linkClasses} disabled>
          Siguiente →
        </Button>
      )}
    </nav>
  );
}