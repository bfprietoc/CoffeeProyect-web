import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { RoastCurve } from "./roast-curve";

describe("RoastCurve", () => {
  beforeEach(() => {
    Object.defineProperty(window, "scrollY", { value: 0, writable: true, configurable: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renderiza el SVG con aria-label descriptivo (role=img)", () => {
    render(<RoastCurve />);
    const svg = screen.getByRole("img");
    expect(svg).toBeInTheDocument();
    expect(svg.getAttribute("aria-label")).toMatch(/202 °C/);
  });

  it("empieza sin dibujar (progreso 0: 0.0 min · 25 °C) con la trayectoria fantasma", () => {
    const { container } = render(<RoastCurve />);
    expect(screen.getByText("0.0 min · 25 °C")).toBeInTheDocument();
    // fantasma punteado + curva principal
    const paths = container.querySelectorAll("path[stroke='#b0652a']");
    expect(paths.length).toBe(2);
    expect(paths[0].getAttribute("stroke-dasharray")).toBe("3 5");
  });

  it("con el scroll dibuja la curva y avanza el punto (scrollytelling)", () => {
    Object.defineProperty(window, "innerHeight", { value: 1000, writable: true, configurable: true });
    Object.defineProperty(window, "scrollY", { value: 400, writable: true, configurable: true });
    // jsdom no corre rAF de verdad: ejecución sincrónica
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    const { container } = render(<RoastCurve />);

    // el efecto lee scrollY al montar → progreso = 400 / 800 = 0.5

    const paths = container.querySelectorAll("path[stroke='#b0652a']");
    const main = paths[1];
    expect(Number(main.getAttribute("stroke-dashoffset"))).toBeCloseTo(0.5, 2);
    // minuto 6.5 → entre 168° (6 min) y 176° (7 min) ≈ 172°
    expect(screen.getByText(/6\.5 min · 17[0-9] °C/)).toBeInTheDocument();
  });

  it("muestra el pie con caption personalizado", () => {
    render(<RoastCurve caption="curva — Nariño Gesha" />);
    expect(screen.getByText("curva — Nariño Gesha")).toBeInTheDocument();
  });

  it("con prefers-reduced-motion dibuja la curva completa sin esperar scroll", () => {
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    vi.spyOn(window, "matchMedia").mockImplementation((query) =>
      ({
        matches: query.includes("reduced-motion"),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
    );
    render(<RoastCurve />);
    expect(screen.getByText("13.0 min · 202 °C")).toBeInTheDocument();
  });
});