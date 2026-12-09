import Link from "next/link";
import { cn } from "cn";

type Tone = "yellow" | "green" | "ink";
type Tilt = -1 | 0 | 1;

interface DoodleLinkProps {
  href: string;
  /** Eq. de los `.doodle` de la demo 32: chips ink con sombra dura. */
  tone?: Tone;
  /** Rotación sutil (como .d1 6deg / .d2 -5deg de la demo, amortiguada). */
  tilt?: Tilt;
  className?: string;
  children: React.ReactNode;
}

const TONES: Record<Tone, string> = {
  // .d2 de la demo: yellow sobre ink
  yellow: "bg-zine-yellow text-foreground shadow-hard-sm hover:shadow-none",
  // .d1 de la demo: green + texto blanco
  green: "bg-zine-green text-white shadow-hard-sm hover:shadow-none",
  // .cta de la demo: ink con sombra rosa
  ink: "bg-primary text-primary-foreground shadow-[3px_3px_0_var(--zine-pink)] hover:shadow-[1.5px_1.5px_0_var(--zine-pink)]",
};

const TILTS: Record<Tilt, string> = {
  [-1]: "motion-safe:-rotate-2",
  0: "",
  1: "motion-safe:rotate-2",
};

/**
 * Link estilo "doodle" de la demo 32 (`.d1`, `.d2`, `.cta`): chip
 * rotado con borde ink 2.5px, bold uppercase y sombra dura. Hover =
 * se hunde (translate + sombra reducida). La rotación solo aplica en
 * md+ y con motion-safe (mobile y reduced-motion quedan rectos).
 */
export function DoodleLink({
  href,
  tone = "yellow",
  tilt = 0,
  className,
  children,
}: DoodleLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap border-[2.5px] border-foreground px-3 py-1.5 text-xs font-bold uppercase transition-all sm:text-sm",
        "motion-safe:hover:translate-x-[2px] motion-safe:hover:translate-y-[2px]",
        TONES[tone],
        TILTS[tilt],
        className,
      )}
    >
      {children}
    </Link>
  );
}