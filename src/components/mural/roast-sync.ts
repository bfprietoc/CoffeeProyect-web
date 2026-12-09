/**
 * Puente mínimo entre la curva de tueste (RoastCurve, solo home) y el
 * campo de granos (BeanField, en el layout de todas las páginas públicas).
 *
 * Store externo a propósito: el rAF de BeanField lee el valor por frame
 * (vía ref), así que notificar el progreso NO provoca re-renders de React
 * — a 60fps no debería pisar el hilo de pintado.
 */
type Listener = (roast: number) => void;

/** Tueste por defecto: verde crudo (0) — los granos arrancan
 * claritos/verdes y se oscurecen con el progreso de la curva. */
export const DEFAULT_ROAST = 0;

let current = DEFAULT_ROAST;
const listeners = new Set<Listener>();

/** Fija el tueste global (0 = verde crudo, 1 = tostado oscuro). */
export function setBeanRoast(value: number) {
  current = Math.min(1, Math.max(0, value));
  listeners.forEach((fn) => fn(current));
}

export function getBeanRoast() {
  return current;
}

/** Suscribe un listener; se invoca de inmediato con el valor actual.
 * Devuelve la función de des suscripción. */
export function subscribeBeanRoast(fn: Listener) {
  listeners.add(fn);
  fn(current);
  return () => {
    listeners.delete(fn);
  };
}