import { cn } from "cn";

/**
 * Marquesina animada (demo 43, eq. `.marquee`) — banda ink con texto
 * Anton mayúsculo. Duplica el contenido para el loop; la copia va
 * aria-hidden y la animación respeta prefers-reduced-motion.
 */
function Marquee({
  className,
  children,
  speed = 30,
}: {
  className?: string;
  children: React.ReactNode;
  /** Duración del loop en segundos. */
  speed?: number;
}) {
  return (
    <div
      data-slot="marquee"
      className={cn(
        "group/marquee overflow-hidden border-y-[2.5px] border-foreground bg-primary py-2.5 text-primary-foreground",
        className,
      )}
    >
      <div
        className="flex w-max animate-marquee whitespace-nowrap font-display text-[15px] uppercase group-hover/marquee:[animation-play-state:paused] motion-reduce:animate-none"
        style={{ animationDuration: `${speed}s` }}
      >
        <span className="flex shrink-0 items-center">{children}</span>
        <span aria-hidden="true" className="flex shrink-0 items-center">
          {children}
        </span>
      </div>
    </div>
  );
}

export { Marquee };