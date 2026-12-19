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
  // La pista de 240vh y el sticky son solo desktop (md+): en viewports
  // cortos o móviles la caja de la curva es más alta que la ventana y un
  // sticky ahí la dejaba tapando secciones posteriores (los banners).
  // En móvil la curva fluye en su lugar normal.
  return (
    <section ref={trackRef} aria-label="Curva de tueste" className="relative py-10 md:h-[240vh] md:py-0">
      <div className="mx-auto max-w-3xl px-4 md:sticky md:top-24">
        <RoastCurve trackRef={trackRef} />
      </div>
    </section>
  );
}