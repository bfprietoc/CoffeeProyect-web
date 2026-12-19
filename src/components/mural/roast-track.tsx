"use client";

import { useRef } from "react";
import { RoastCurve } from "./roast-curve";

/**
 * Pista dedicada de scrollytelling para la curva de tueste: una sección de
 * ~2,4 viewports donde la curva queda sticky mientras el scroll dibuja el
 * tueste (progreso relativo a la pista, ver RoastCurve.trackRef). Así la
 * curva nunca se superpone con secciones posteriores (la marquesina) y el
 * tueste tarda ~2 viewports en completarse, con los granos del fondo
 * cambiando de color al mismo ritmo.
 */
export function RoastTrack() {
  const trackRef = useRef<HTMLElement>(null);
  return (
    <section ref={trackRef} aria-label="Curva de tueste" className="relative h-[240vh]">
      <div className="sticky top-24 mx-auto max-w-3xl px-4">
        <RoastCurve trackRef={trackRef} />
      </div>
    </section>
  );
}