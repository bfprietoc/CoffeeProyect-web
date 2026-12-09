import { cn } from "cn";

/**
 * Sticker circular rotado de la identidad mural (demo 43, eq. `.sticker`).
 * Decorativo-informativo: úsalo para estados de stock o destacados.
 *
 * Variantes de fondo con los acentos zine; texto corto (1-3 palabras).
 */
function Sticker({
  className,
  tone = "pink",
  ...props
}: React.ComponentProps<"span"> & {
  tone?: "pink" | "red" | "green" | "blue" | "orange" | "yellow";
}) {
  const tones: Record<string, string> = {
    pink: "bg-zine-pink text-white",
    red: "bg-zine-red text-white",
    green: "bg-zine-green text-white",
    blue: "bg-zine-blue text-white",
    orange: "bg-zine-orange text-white",
    yellow: "bg-zine-yellow text-foreground",
  };
  return (
    <span
      data-slot="sticker"
      className={cn(
        "absolute -top-3.5 -right-3 z-10 flex size-14 rotate-10 items-center justify-center rounded-full border-[2.5px] border-foreground text-center font-display text-[11px] leading-[1.05] uppercase",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export { Sticker };