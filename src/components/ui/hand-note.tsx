import { cn } from "cn";

/**
 * Anotación manuscrita (demo 43, eq. `.hand`) — Caveat rotado.
 * Decorativa: aria-hidden.
 */
function HandNote({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden="true"
      data-slot="hand-note"
      className={cn(
        "inline-block -rotate-3 font-hand text-2xl font-bold text-zine-orange",
        className,
      )}
      {...props}
    />
  );
}

export { HandNote };