"use client";

import { useEffect, useRef } from "react";
import { cn } from "cn";
import { subscribeBeanRoast } from "@/components/mural/roast-sync";

interface BeanFieldProps {
  /** Cantidad de granos (default 260, como la demo 43). */
  count?: number;
  /** 0 = verde crudo, 1 = tostado oscuro (default 1). El valor global del
   * store (roast-sync) lo pisa frame a frame: la curva de tueste del home
   * va "tostando" los granos en vivo. */
  roast?: number;
  /** Opacidad del canvas (default 0.34). */
  opacity?: number;
  className?: string;
}

interface Bean {
  /** Posición normalizada (0..1): sobrevivir a resizes sin regenerar. */
  nx: number;
  ny: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  tone: number;
}

/**
 * Campo de granos generativo (demo 43 — porter de `makeBeanField` en
 * public/landings/data.js). Canvas fijo, decorativo y no interactivo:
 * pointer-events none, aria-hidden, z-index -1.
 *
 * Performance: el rAF se pausa cuando el tab no es visible
 * (document.visibilityState) y cuando el canvas sale del viewport
 * (IntersectionObserver). Con prefers-reduced-motion solo se dibuja
 * un frame estático (sin deriva ni repulsión del cursor).
 */
export function BeanField({
  count = 260,
  roast = 0,
  opacity = 0.34,
  className,
}: BeanFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let W = 0;
    let H = 0;
    let beans: Bean[] = [];
    const mouse = { x: -9999, y: -9999 };
    let rafId = 0;
    let running = true;
    let inViewport = true;

    const rand = (a: number, b: number) => a + Math.random() * (b - a);

    // Tueste vivo: el rAF lee el valor del store (ref local) sin re-render
    // de React — la curva de tueste del home "tuesta" los granos en vivo.
    let liveRoast = roast;
    const unsubscribe = subscribeBeanRoast((v) => {
      liveRoast = v;
    });

    function resize() {
      const w = canvas!.clientWidth;
      const h = canvas!.clientHeight;
      // Reescala las posiciones en vez de regenerarlas: en móvil la barra del
      // navegador aparece/desaparece con el scroll y dispara resize; un
      // regenerate telepuertoaba todos los granos a posiciones random.
      if (W > 0 && H > 0 && beans.length > 0 && (w !== W || h !== H)) {
        const sx = w / W;
        const sy = h / H;
        for (const b of beans) {
          b.x *= sx;
          b.y *= sy;
          b.nx = b.x / w;
          b.ny = b.y / h;
        }
      }
      W = w;
      H = h;
      canvas!.width = W * dpr;
      canvas!.height = H * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function place() {
      beans = Array.from({ length: count }, () => ({
        nx: Math.random(),
        ny: Math.random(),
        x: 0,
        y: 0,
        vx: rand(-0.12, 0.12),
        vy: rand(-0.1, 0.1),
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.0018, 0.0018),
        // ~50% más grandes que la demo (rand(5,11)) — pedido del dueño.
        size: rand(7.5, 16.5),
        tone: Math.random(),
      }));
      for (const b of beans) {
        b.x = b.nx * W;
        b.y = b.ny * H;
      }
    }

    function drawBean(b: Bean) {
      ctx!.save();
      ctx!.translate(b.x, b.y);
      ctx!.rotate(b.rot);
      // Rampa propia (pedido del dueño): 0 = verde crudo clarito,
      // 1 = café un pelo más oscuro que el tope de la demo 32.
      // `v` conserva la variación por grano del original.
      const k = liveRoast;
      const v = 0.88 + b.tone * 0.24;
      const r = Math.round((146 + (140 - 146) * k) * v);
      const g = Math.round((156 + (78 - 156) * k) * v);
      const bl = Math.round((104 + (34 - 104) * k) * v);
      ctx!.fillStyle = `rgba(${r},${g},${bl},${0.5 + k * 0.35})`;
      ctx!.beginPath();
      ctx!.ellipse(0, 0, b.size, b.size * 0.68, 0, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.strokeStyle = "rgba(14,11,8,.8)";
      ctx!.lineWidth = 1.1;
      ctx!.beginPath();
      ctx!.moveTo(-b.size * 0.72, 0);
      ctx!.quadraticCurveTo(0, b.size * 0.28, b.size * 0.72, 0);
      ctx!.stroke();
      ctx!.restore();
    }

    function frame() {
      ctx!.clearRect(0, 0, W, H);
      for (const b of beans) {
        if (!reducedMotion) {
          b.x += b.vx;
          b.y += b.vy;
          b.rot += b.vr;
          const dx = b.x - mouse.x;
          const dy = b.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 130 * 130) {
            const d = Math.sqrt(d2) || 1;
            const f = ((130 - d) / 130) * 1.6;
            b.x += (dx / d) * f;
            b.y += (dy / d) * f;
            // La repulsión suma giro, pero con tope: sin clamp el vr se
            // acumulaba frame a frame y los granos terminaban dando vueltas
            // a velocidad absurda al pasar el cursor muchas veces.
            b.vr = Math.max(
              -0.004,
              Math.min(0.004, b.vr + (dx > 0 ? 1 : -1) * 0.0012),
            );
          }
          if (b.x < -20) b.x = W + 20;
          if (b.x > W + 20) b.x = -20;
          if (b.y < -20) b.y = H + 20;
          if (b.y > H + 20) b.y = -20;
        }
        drawBean(b);
      }
      if (running && inViewport && !document.hidden) {
        rafId = requestAnimationFrame(frame);
      }
    }

    function resume() {
      if (!rafId && running && inViewport && !document.hidden) {
        rafId = requestAnimationFrame(frame);
      }
    }

    function stop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      const r = canvas!.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onPointerLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };
    const onResize = () => {
      resize();
    };
    const onVisibility = () => {
      running = !document.hidden;
      if (running) resume();
      else stop();
    };

    resize();
    place();

    if (reducedMotion) {
      // Frame estático único: sin deriva, sin repulsión, sin rAF.
      frame();
    } else {
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerleave", onPointerLeave);
      window.addEventListener("resize", onResize);
      document.addEventListener("visibilitychange", onVisibility);
      const io = new IntersectionObserver(
        ([entry]) => {
          inViewport = entry.isIntersecting;
          if (inViewport) resume();
          else stop();
        },
        { threshold: 0 },
      );
      io.observe(canvas);
      resume();
      return () => {
        stop();
        unsubscribe();
        io.disconnect();
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerleave", onPointerLeave);
        window.removeEventListener("resize", onResize);
        document.removeEventListener("visibilitychange", onVisibility);
      };
    }
    return () => unsubscribe();
  }, [count, roast]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-0 -z-10 h-full w-full",
        className,
      )}
      style={{ opacity }}
    />
  );
}