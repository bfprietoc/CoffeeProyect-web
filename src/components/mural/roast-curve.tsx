import { cn } from "cn";

/**
 * Curva de tueste real (aprox. Huila Caturra, tueste medio): minutos → °C.
 * Port estático del scrollytelling de la demo 12 (12-scrolltueste.html):
 * mismos datos y misma geometría del SVG, sin animación de scroll.
 */
const DATA: [number, number][] = [
  [0, 25], [1, 95], [2, 120], [3, 135], [4, 148], [5, 158], [6, 168],
  [7, 176], [8, 183], [9, 189], [10, 194], [11, 198], [12, 201], [13, 202],
];

const W = 400;
const H = 260;
const X0 = 34;
const Y0 = 230;
const MAX_X = 390;
const MAX_Y = 20;
const MAX_T = 210;
const MAX_M = 13;

function pt(m: number, t: number): [number, number] {
  return [X0 + (m / MAX_M) * (MAX_X - X0), Y0 - (t / MAX_T) * (Y0 - MAX_Y)];
}

const PATH_D = DATA.map(
  (d, i) =>
    (i ? "L" : "M") +
    pt(d[0], d[1])
      .map((v) => v.toFixed(1))
      .join(" "),
).join(" ");

const [END_X, END_Y] = pt(13, 202);

interface RoastCurveProps {
  /** Pie de la caja (eq. .cap de la demo). */
  caption?: string;
  className?: string;
}

/**
 * Caja de la curva de tueste estilo ficha de lab (eq. `.curve-box` de la
 * demo 12): fondo translúcido, borde ink, ejes y curva tostada, pie mono.
 * Decorativa-informativa: el SVG lleva role=img con aria-label.
 */
export function RoastCurve({
  caption = "curva de tueste — Huila Caturra",
  className,
}: RoastCurveProps) {
  return (
    <div
      className={cn(
        "border-[2.5px] border-foreground bg-white/55 p-5 shadow-hard-sm",
        className,
      )}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Curva de tueste: de 25 °C al minuto 0 a 202 °C al minuto 13, con primer crack a los 9 minutos"
        className="block h-auto w-full"
      >
        {/* ejes */}
        <line x1={X0} y1={Y0} x2={MAX_X} y2={Y0} stroke="var(--foreground)" strokeWidth="1.5" />
        <line x1={X0} y1={Y0} x2={X0} y2={MAX_Y} stroke="var(--foreground)" strokeWidth="1.5" />
        {/* curva */}
        <path d={PATH_D} fill="none" stroke="#b0652a" strokeWidth="3" strokeLinecap="round" />
        {/* punto final (descarga) */}
        <circle r="6" fill="var(--foreground)" cx={END_X} cy={END_Y} />
        <text
          x={MAX_X}
          y={248}
          textAnchor="end"
          fontFamily="var(--font-space-mono), monospace"
          fontSize="9"
          fill="#8a7f6a"
        >
          MINUTOS →
        </text>
        <text
          x={10}
          y={20}
          fontFamily="var(--font-space-mono), monospace"
          fontSize="9"
          fill="#8a7f6a"
          transform="rotate(-90 14 120)"
        >
          TEMP °C
        </text>
        {/* hitos: primer crack y descarga */}
        <circle r="3.5" fill="#b0652a" cx={pt(9, 189)[0]} cy={pt(9, 189)[1]} />
        <text
          x={pt(9, 189)[0]}
          y={pt(9, 189)[1] - 10}
          textAnchor="middle"
          fontFamily="var(--font-space-mono), monospace"
          fontSize="9"
          fill="var(--foreground)"
        >
          1er crack · 189°
        </text>
      </svg>
      <div className="mt-2.5 flex justify-between font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
        <span>{caption}</span>
        <span>13.0 min · 202 °C</span>
      </div>
    </div>
  );
}