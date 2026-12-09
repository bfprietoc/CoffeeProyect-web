import { describe, it, expect, beforeEach } from "vitest";
import {
  setBeanRoast,
  getBeanRoast,
  subscribeBeanRoast,
  DEFAULT_ROAST,
} from "./roast-sync";

describe("roast-sync", () => {
  beforeEach(() => {
    setBeanRoast(DEFAULT_ROAST);
  });

  it("arranca en crudo (0) — los granos base son claritos/verdes", () => {
    expect(DEFAULT_ROAST).toBe(0);
    expect(getBeanRoast()).toBe(0);
  });

  it("setBeanRoast clampea a [0, 1]", () => {
    setBeanRoast(5);
    expect(getBeanRoast()).toBe(1);
    setBeanRoast(-3);
    expect(getBeanRoast()).toBe(0);
  });

  it("notifica a los suscriptores (puente curva → granos)", () => {
    const seen: number[] = [];
    const unsubscribe = subscribeBeanRoast((v) => seen.push(v));
    setBeanRoast(0.25);
    setBeanRoast(1);
    // invocación inicial + dos cambios
    expect(seen).toEqual([DEFAULT_ROAST, 0.25, 1]);
    unsubscribe();
  });

  it("unsubscribe deja de recibir notificaciones", () => {
    const seen: number[] = [];
    const unsubscribe = subscribeBeanRoast((v) => seen.push(v));
    unsubscribe();
    setBeanRoast(0.9);
    expect(seen).toEqual([DEFAULT_ROAST]); // solo la invocación inicial
  });
});