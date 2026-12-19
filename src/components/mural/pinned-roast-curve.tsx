"use client";

import { useEffect, useRef, useState } from "react";
import { subscribeBeanRoast } from "./roast-sync";
import { RoastCurve } from "./roast-curve";

/**
 * Fija la curva de tueste con `position: fixed` mientras el tueste corre y
 * la suelta exactamente cuando termina (roast = 1) o cuando la sección ya
 * pasó de pantalla. El ritmo (cuántos viewports de scroll por tueste
 * completo) lo fija `SCROLL_VIEWPORTS` en roast-curve.tsx.
 *
 * Solo en desktop (md+); en móvil y con prefers-reduced-motion la curva
 * fluye en su lugar normal. El slot reserva el alto de la curva mientras
 * está fija para que el layout no salte.
 */
export function PinnedRoastCurve() {
  const slotRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);
  const [box, setBox] = useState({ left: 0, width: 0, height: 0 });

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let roast = 0;
    let raf = 0;

    const measure = () => {
      const slot = slotRef.current;
      const inner = innerRef.current;
      if (!slot || !inner) return;
      const r = slot.getBoundingClientRect();
      setBox({ left: r.left, width: r.width, height: inner.offsetHeight });
    };

    const evaluate = () => {
      raf = 0;
      const slot = slotRef.current;
      if (!slot) return;
      // Fijada mientras el tueste esté en curso y la sección aún en pantalla.
      const shouldPin =
        mq.matches &&
        !reduced &&
        roast > 0 &&
        roast < 1 &&
        slot.getBoundingClientRect().bottom > 96;
      setPinned((p) => (p === shouldPin ? p : shouldPin));
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(evaluate);
    };

    measure();
    const unsub = subscribeBeanRoast((v) => {
      roast = v;
      schedule();
    });
    const onResize = () => {
      measure();
      schedule();
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      unsub();
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div ref={slotRef} style={pinned ? { height: box.height } : undefined}>
      <div
        ref={innerRef}
        className="motion-safe:md:rotate-1"
        style={
          pinned ? { position: "fixed", top: 96, left: box.left, width: box.width } : undefined
        }
      >
        <RoastCurve />
      </div>
    </div>
  );
}