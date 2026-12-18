import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RoastCurve } from "./roast-curve";

/** rAF síncrono (jsdom no lo corre de verdad). */
function mockRafSync() {
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    cb(0);
    return 1;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
}

describe("RoastCurve", () => {
  beforeEach(() => {
    Object.defineProperty(window, "scrollY", { value: 0, writable: true, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 1000, writable: true, configurable: true });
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
    mockRafSync();
    Object.defineProperty(window, "scrollY", { value: 125, writable: true, configurable: true });
    const { container } = render(<RoastCurve />);

    // progreso = 125 / 250 = 0.5 (SCROLL_VIEWPORTS 0.25 × innerHeight 1000)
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
    mockRafSync();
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
    expect(screen.getByText(/13\.0 min · 202 °C/)).toBeInTheDocument();
  });

  describe("captura con rueda (hover)", () => {
    it("la rueda dibuja la curva y hace preventDefault (página quieta)", async () => {
      mockRafSync();
      const user = userEvent.setup();
      const { container } = render(<RoastCurve />);
      const box = container.firstElementChild as HTMLElement;

      await user.hover(box);

      // wheel sintético: 450px de rango 900 → progreso 0.5
      let prevented = true;
      act(() => {
        prevented = !box.dispatchEvent(
          new WheelEvent("wheel", { deltaY: 450, cancelable: true, bubbles: true }),
        );
      });
      expect(prevented).toBe(true); // preventDefault llamado → página quieta

      const paths = container.querySelectorAll("path[stroke='#b0652a']");
      expect(Number(paths[1].getAttribute("stroke-dashoffset"))).toBeCloseTo(0.5, 2);
      expect(screen.getByText(/rueda ↓/)).toBeInTheDocument();
    });

    it("al completar la curva (progress=1) libera la página: wheel ya no se previene", async () => {
      mockRafSync();
      const user = userEvent.setup();
      const { container } = render(<RoastCurve />);
      const box = container.firstElementChild as HTMLElement;

      await user.hover(box);
      act(() => {
        box.dispatchEvent(new WheelEvent("wheel", { deltaY: 1200, cancelable: true, bubbles: true }));
      });

      expect(screen.getByText(/13\.0 min · 202 °C/)).toBeInTheDocument();

      // el chip DROP aparece al completar la curva
      const dropGroup = Array.from(container.querySelectorAll("g")).find(
        (g) => g.textContent?.includes("DROP"),
      );
      expect(dropGroup).toBeTruthy();
      expect((dropGroup as SVGElement).style.opacity).toBe("1");

      // tueste completo: la rueda ya no captura
      let prevented2 = true;
      act(() => {
        prevented2 = !box.dispatchEvent(
          new WheelEvent("wheel", { deltaY: 100, cancelable: true, bubbles: true }),
        );
      });
      expect(prevented2).toBe(false);
    });

    it("sin hover la rueda no captura (el scroll de página fluye)", async () => {
      mockRafSync();
      const { container } = render(<RoastCurve />);
      const box = container.firstElementChild as HTMLElement;

      let prevented = true;
      act(() => {
        prevented = !box.dispatchEvent(
          new WheelEvent("wheel", { deltaY: 450, cancelable: true, bubbles: true }),
        );
      });
      expect(prevented).toBe(false);
      expect(screen.getByText("0.0 min · 25 °C")).toBeInTheDocument();
    });

    it("el chip DROP está oculto mientras la curva no está completa", () => {
      mockRafSync();
      const { container } = render(<RoastCurve />);
      const dropGroup = Array.from(container.querySelectorAll("g")).find(
        (g) => g.textContent?.includes("DROP"),
      );
      expect(dropGroup).toBeTruthy();
      expect((dropGroup as SVGElement).style.opacity).toBe("0");
    });
  });
});