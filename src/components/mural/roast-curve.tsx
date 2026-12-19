"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
import { setBeanRoast, DEFAULT_ROAST } from "./roast-sync";

/**
 * Curva de tueste real (aprox. Huila Caturra, tueste medio): minutos → °C.
 * Port del scrollytelling de la demo 12 (12-scrolltueste.html).
 *
 * Dos modos de dibujo:
 * 1. Scroll de página: la curva progresa con window.scrollY.
 * 2. Hover + rueda ("captura"): con el puntero encima, la rueda dibuja la
 *    curva y la página queda quieta (wheel preventDefault) hasta que el
 *    tueste termina (progress = 1); recién ahí se libera el scroll.
 *
 * Con prefers-reduced-motion la curva aparece completa desde el inicio.
 */
const DATA: [number, number][] = [
  [0, 25], [1, 95], [2, 120], [3, 135], [4, 148], [5, 158], [6, 168],
  [7, 176], [8, 183], [9, 189], [10, 194], [11, 198], [12, 201], [13, 202],
];

const MAX_MIN = 13;
/** Viewports de scroll que tardan en dibujar la curva completa (y por tanto
 * el cambio de color de los granos del fondo): más valor = transición más
 * pausada. La curva queda fija en pantalla hasta terminar vía
 * PinnedRoastCurve, así que el ritmo no depende de la altura del hero. */
const SCROLL_VIEWPORTS = 0.8;
/** Píxeles de rueda (acumulados) para dibujar la curva completa. */
const WHEEL_RANGE = 900;
/** Umbral de completitud: con flotantes, `>= 1` exacto puede nunca darse. */
const DONE_AT = 0.995;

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

const pathD = (rows: [number, number][]) =>
  rows.map((d, i) => (i ? "L" : "M") + pt(d[0], d[1]).map((v) => v.toFixed(1)).join(" ")).join(" ");

const PATH_D = pathD(DATA);
/** Fase Maillard (~148°→189°, min 4→9): se resalta en yellow bajo la curva
 * (halo), como las fases de la demo 12. */
const MAILLARD_D = pathD(DATA.slice(4, 10));
const MAI_LABEL = pt(6.2, 172);
/** Descarga: la salida del tambor (min ~11.5, ~201°), chip naranja. */
const DROP_LABEL = pt(11.4, 200);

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

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const CRACK = pt(9, 189);

interface RoastCurveProps {
  /** Pie de la caja (eq. .cap de la demo). */
  caption?: string;
  className?: string;
  /** Pista dedicada (RoastTrack): el progreso pasa a ser relativo a esta
   * sección en vez del scroll de página completa. */
  trackRef?: React.RefObject<HTMLElement | null>;
}

export function RoastCurve({
  caption = "curva de tueste — Huila Caturra",
  className,
  trackRef,
}: RoastCurveProps) {
  const [progress, setProgress] = useState(0);
  // Con el puntero encima, la caja se queda fija (sticky) durante el scroll
  // para poder verla dibujarse; al retirarlo vuelve a su lugar (eq. sticky
  // de la demo 12, gatillado por hover).
  const [pinned, setPinned] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);
  // Estado del modo de dibujo (refs: los handlers son listeners nativos,
  // no se pueden re-suscribir por render).
  const hoveringRef = useRef(false);
  const doneRef = useRef(false);
  /** Valor de la rueda durante la captura (null = fuera de captura; la
   * curva vuelve al progreso del scroll — "devuelve" el trazo). */
  const captureRef = useRef<number | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => {
        doneRef.current = true;
        setProgress(1);
        setBeanRoast(1); // curva completa = granos tostados
      });
      return () => cancelAnimationFrame(id);
    }

    const scrollProgress = () => {
      // Modo pista (RoastTrack): el progreso es relativo a la pista — empieza
      // cuando su centro llega al centro del viewport y termina cuando su
      // borde inferior llega ahí (~2 viewports de recorrido, independiente
      // de la altura del hero). Sin pista: scroll de página completo.
      const track = trackRef?.current;
      if (track) {
        const rect = track.getBoundingClientRect();
        const denom = rect.height - window.innerHeight * 0.5;
        if (denom <= 0) return 0;
        return clamp01((window.innerHeight * 0.5 - rect.top) / denom);
      }
      return clamp01(window.scrollY / (window.innerHeight * SCROLL_VIEWPORTS));
    };

    const onScroll = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        // Replay: volver al tope de la página reinicia la historia (aunque
        // estuviera "done").
        if (window.scrollY < window.innerHeight * 0.05) doneRef.current = false;
        if (hoveringRef.current || doneRef.current) return;
        captureRef.current = null; // fuera de captura: manda el scroll
        const next = scrollProgress();
        setProgress(next);
        // Los granos del fondo se tuestean al mismo ritmo que la curva.
        setBeanRoast(next);
      });
    };

    // Wheel con captura: la rueda dibuja la curva y la página NO se mueve
    // hasta que el tueste termina. Listener nativo { passive: false }
    // porque el onWheel de React no permite preventDefault.
    const box = boxRef.current;
    const onWheel = (e: WheelEvent) => {
      if (!hoveringRef.current || doneRef.current) return;
      e.preventDefault(); // página quieta: el scroll aplica solo a la curva
      // deltaMode 1 = líneas (~16px), 2 = páginas; normalizamos a px
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      // La captura empieza desde el progreso visual actual (scroll o rueda)
      const current = captureRef.current ?? scrollProgress();
      const next = clamp01(current + delta / WHEEL_RANGE);
      captureRef.current = next;
      setProgress(next);
      setBeanRoast(next); // los granos se tuestean con la rueda
      if (next >= DONE_AT) doneRef.current = true; // tueste completo: liberar
    };
    box?.addEventListener("wheel", onWheel, { passive: false });

    // Lectura inicial también diferida a un frame.
    const initial = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      box?.removeEventListener("wheel", onWheel);
      cancelAnimationFrame(rafRef.current);
      cancelAnimationFrame(initial);
      // Al salir del home, los granos vuelven al tueste medio de la demo 32.
      setBeanRoast(DEFAULT_ROAST);
    };
    // trackRef es un ref estable: no re-suscribe, solo satisface la regla.
  }, [trackRef]);

  const minute = progress * MAX_MIN;
  const [dotX, dotY] = pt(minute, tempAt(minute));

  return (
    <div
      ref={boxRef}
      onPointerEnter={() => {
        hoveringRef.current = true;
        setPinned(true);
      }}
      onPointerLeave={() => {
        hoveringRef.current = false;
        // Sin captura: la curva vuelve al progreso del scroll (devuelve).
        captureRef.current = null;
        setPinned(false);
      }}
      className={cn(
        "border-[2.5px] border-foreground bg-white/55 p-6 shadow-hard-sm transition-shadow",
        pinned && "md:sticky md:top-24 md:z-20 shadow-hard",
        className,
      )}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Curva de tueste: de 25 °C al minuto 0 a 202 °C al minuto 13, con primer crack a los 9 minutos. Se dibuja con el scroll; con el cursor encima, la rueda la dibuja sin mover la página."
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

        {/* halo yellow de la fase Maillard (debajo de la curva principal) */}
        <path
          d={MAILLARD_D}
          fill="none"
          stroke="var(--zine-yellow)"
          strokeWidth="7"
          strokeOpacity="0.9"
          strokeLinecap="round"
        />

        {/* curva dibujada (pathLength=1 normaliza el trazo) */}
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

        {/* etiqueta de la fase Maillard (chip yellow, eq. .doodle) */}
        <rect
          x={MAI_LABEL[0] - 33}
          y={MAI_LABEL[1] + 16}
          width="66"
          height="16"
          fill="var(--zine-yellow)"
          stroke="var(--foreground)"
          strokeWidth="1.5"
        />
        <text
          x={MAI_LABEL[0]}
          y={MAI_LABEL[1] + 27.5}
          textAnchor="middle"
          fontFamily="var(--font-space-mono), monospace"
          fontSize="9"
          fontWeight="700"
          fill="var(--foreground)"
        >
          MAILLARD
        </text>

        {/* DROP: aparece (con su línea guía) solo cuando la curva llega
            al final — el tueste terminó en la descarga */}
        <g
          style={{
            opacity: progress >= DONE_AT ? 1 : 0,
            transition: "opacity 0.35s ease",
          }}
          aria-hidden="true"
        >
          {/* línea guía del chip al punto final (descarga) */}
          <line
            x1={DROP_LABEL[0]}
            y1={DROP_LABEL[1] + 16}
            x2={pt(MAX_MIN, 202)[0]}
            y2={pt(MAX_MIN, 202)[1]}
            stroke="var(--foreground)"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <rect
            x={DROP_LABEL[0] - 24}
            y={DROP_LABEL[1] + 16}
            width="48"
            height="16"
            fill="var(--zine-orange)"
            stroke="var(--foreground)"
            strokeWidth="1.5"
          />
          <text
            x={DROP_LABEL[0]}
            y={DROP_LABEL[1] + 27.5}
            textAnchor="middle"
            fontFamily="var(--font-space-mono), monospace"
            fontSize="9"
            fontWeight="700"
            fill="#ffffff"
          >
            DROP
          </text>
        </g>
      </svg>
      <div className="mt-2.5 flex justify-between font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
        <span>{caption}</span>
        <span aria-live="off">
          {pinned && progress < DONE_AT ? "rueda ↓ " : ""}
          {minute.toFixed(1)} min · {Math.round(tempAt(minute))} °C
          {progress >= DONE_AT ? " ✓" : ""}
        </span>
      </div>
    </div>
  );
}