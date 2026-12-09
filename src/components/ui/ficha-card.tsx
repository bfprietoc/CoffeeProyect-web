import { cn } from "cn";

/**
 * Ficha con strip de la identidad mural (demo 43, eq. `.ficha`).
 * Card de borde ink 2.5px con sombra dura y rotación alterna por posición
 * (nth-child en la demo → prop `tilt` aquí). En mobile la rotación se
 * desactiva vía media query (clase md:) y con prefers-reduced-motion.
 */
function FichaCard({
  className,
  tilt = 0,
  ...props
}: React.ComponentProps<"div"> & { tilt?: -1 | 0 | 1 }) {
  const tilts: Record<number, string> = {
    [-1]: "md:-rotate-[0.8deg]",
    0: "",
    1: "md:rotate-[0.7deg]",
  };
  return (
    <div
      data-slot="ficha-card"
      className={cn(
        "relative border-[2.5px] border-foreground bg-card shadow-hard transition-transform duration-150 motion-safe:hover:-translate-y-[3px] md:hover:rotate-0",
        tilts[tilt],
        className,
      )}
      {...props}
    />
  );
}

/**
 * Banda superior ink de la ficha (eq. `.ficha .strip`): texto mono crema,
 * énfasis amarillo a la izquierda.
 */
function FichaStrip({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="ficha-strip"
      className={cn(
        "flex items-center justify-between bg-primary px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-primary-foreground uppercase",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export { FichaCard, FichaStrip };