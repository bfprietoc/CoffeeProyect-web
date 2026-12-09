import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RoastCurve } from "./roast-curve";

describe("RoastCurve", () => {
  it("renderiza el SVG con aria-label descriptivo (role=img)", () => {
    render(<RoastCurve />);
    const svg = screen.getByRole("img");
    expect(svg).toBeInTheDocument();
    expect(svg.getAttribute("aria-label")).toMatch(/202 °C/);
  });

  it("dibuja la curva y los ejes", () => {
    const { container } = render(<RoastCurve />);
    // curva (stroke tostado) + 2 ejes + 2 hitos
    expect(container.querySelector('path[stroke="#b0652a"]')).toBeTruthy();
    expect(container.querySelectorAll("line").length).toBe(2);
  });

  it("muestra el pie con caption y el punto final", () => {
    render(<RoastCurve />);
    expect(screen.getByText("curva de tueste — Huila Caturra")).toBeInTheDocument();
    expect(screen.getByText("13.0 min · 202 °C")).toBeInTheDocument();
  });

  it("acepta caption personalizado", () => {
    render(<RoastCurve caption="curva — Nariño Gesha" />);
    expect(screen.getByText("curva — Nariño Gesha")).toBeInTheDocument();
  });
});