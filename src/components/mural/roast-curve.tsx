"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";

/**
 * Curva de tueste real (aprox. Huila Caturra, tueste medio): minutos → °C.
 * Port del scrollytelling de la demo 12 (12-scrolltueste.html): al hacer
 * scroll, la curva se dibuja progresivamente y el punto recorre la trayectoria
 * (mismo rango: 0 → 13 min). Con prefers-reduced-motion la curva aparece
 * completa desde el inicio, sin listener de scroll.
 */
const DATA: [number, number][] = [
  [0, 25], [1, 95], [2, 120], [3, 135], [4, 148], [5, 158], [6, 168],
  [7, 176], [8, 183], [9, 189], [10, 194], [11, 198], [12, 201], [13, 202],
];

const MAX_MIN = 13;
/** Viewports de scroll que tardan en dibujar la curva completa. */
const SCROLL_VIEWPORTS = 0.8;

const W = 400;
const H = 260;
const X0 = 34;
const Y0 = 230;
const MAX_X = 390;
const MAX_Y = 20;
const MAX_T = 210;

function pt(m: number, t: number): [number, number] {
  return [X0 + (m / MAX_MIN) * (MAX_X - X0), Y0 - (t / MAX_T) * (Y0 - MAX_Y)];
}

const PATH_D = DATA.map(
  (d, i) =>
    (i ? "L" : "M") +
    pt(d[0], d[1])
      .map((v) => v.toFixed(1))
      .join(" "),
).join(" ");

/** Temperatura interpolada en el minuto dado (para el punto y el pie). */
function tempAt(minute: number): number {
  const m = Math.min(MAX_MIN, Math.max(0, minute));
  for (let i = 1; i < DATA.length; i++) {
    if (m <= DATA[i][0]) {
      const [m0, t0] = DATA[i - 1];
      const [m1, t1] = DATA[i];
      return t0 + ((t1 - t0) * (m - m0)) / (m1 - m0);
    }
  }
  return DATA[DATA.length - 1][1];
}

const CRACK = pt(9, 189);

interface RoastCurveProps {
  /** Pie de la caja (eq. .cap de la demo). */
  caption?: string;
  className?: string;
}

export function RoastCurve({
  caption = "curva de tueste — Huila Caturra",
  className,
}: RoastCurveProps) {
  const [progress, setProgress] = useState(0);
  // Con el puntero encima, la caja se queda fija (sticky) durante el scroll
  // para poder verla dibujarse; al retirarlo vuelve a su lugar (eq. sticky
  // de la demo 12, gatillado por hover).
  const [pinned, setPinned] = useState(false);
  const rafRef = useRef(0);

  useEffect(() => {
    // Todos los setProgress van dentro de rAF (no en el cuerpo del efecto).
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setProgress(1));
      return () => cancelAnimationFrame(id);
    }
    const onScroll = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const total = window.innerHeight * SCROLL_VIEWPORTS;
        setProgress(Math.min(1, Math.max(0, window.scrollY / total)));
      });
    };
    // Lectura inicial también diferida a un frame.
    const initial = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafRef.current);
      cancelAnimationFrame(initial);
    };
  }, []);

  const minute = progress * MAX_MIN;
  const [dotX, dotY] = pt(minute, tempAt(minute));

  return (
    <div
      onPointerEnter={() => setPinned(true)}
      onPointerLeave={() => setPinned(false)}
      className={cn(
        "border-[2.5px] border-foreground bg-white/55 p-6 shadow-hard-sm transition-shadow",
        pinned && "md:sticky md:top-24 md:z-20 shadow-hard",
        className,
      )}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Curva de tueste: de 25 °C al minuto 0 a 202 °C al minuto 13, con primer crack a los 9 minutos. Se dibuja con el scroll."
        className="block h-auto w-full"
      >
        {/* ejes */}
        <line x1={X0} y1={Y0} x2={MAX_X} y2={Y0} stroke="var(--foreground)" strokeWidth="1.5" />
        <line x1={X0} y1={Y0} x2={X0} y2={MAX_Y} stroke="var(--foreground)" strokeWidth="1.5" />

        {/* fantasma: trayectoria completa punteada, tenue (guía visual) */}
        <path
          d={PATH_D}
          fill="none"
          stroke="#b0652a"
          strokeOpacity="0.22"
          strokeWidth="2"
          strokeDasharray="3 5"
          strokeLinecap="round"
        />

        {/* curva dibujada con el scroll (pathLength=1 normaliza el trazo) */}
        <path
          d={PATH_D}
          fill="none"
          stroke="#b0652a"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - progress}
        />

        {/* punto que recorre la curva */}
        <circle
          r="6"
          fill="var(--foreground)"
          cx={dotX}
          cy={dotY}
          opacity={progress === 0 ? 0 : 1}
        />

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

        {/* hito: primer crack */}
        <circle r="3.5" fill="#b0652a" cx={CRACK[0]} cy={CRACK[1]} />
        <text
          x={CRACK[0]}
          y={CRACK[1] - 10}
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
        <span aria-live="off">
          {minute.toFixed(1)} min · {Math.round(tempAt(minute))} °C
        </span>
      </div>
    </div>
  );
}