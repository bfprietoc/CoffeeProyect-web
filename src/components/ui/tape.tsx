import { cn } from "cn";

/**
 * Cinta adhesiva decorativa (demo 43, eq. `.tape`) — se superpone al borde
 * superior de un card. puramente decorativa: aria-hidden siempre.
 */
function Tape({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden="true"
      data-slot="tape"
      className={cn(
        "pointer-events-none absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 -rotate-2 border border-foreground/15 bg-zine-yellow/70",
        className,
      )}
      {...props}
    />
  );
}

export { Tape };