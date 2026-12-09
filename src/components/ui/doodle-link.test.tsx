import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { DoodleLink } from "./doodle-link";

describe("DoodleLink", () => {
  it("renderiza un link real con href (role=link, no Button+render)", () => {
    render(<DoodleLink href="/coffees">Catálogo</DoodleLink>);
    const link = screen.getByRole("link", { name: "Catálogo" });
    expect(link).toHaveAttribute("href", "/coffees");
  });

  it("tone yellow aplica fondo zine-yellow por defecto", () => {
    render(<DoodleLink href="/x">X</DoodleLink>);
    expect(screen.getByRole("link").className).toContain("bg-zine-yellow");
  });

  it("tone ink aplica sombra rosa (eq. .cta de la demo 32)", () => {
    render(
      <DoodleLink href="/x" tone="ink">
        X
      </DoodleLink>,
    );
    expect(screen.getByRole("link").className).toContain("--zine-pink");
  });

  it("tilt rota solo con motion-safe (mobile/reduced-motion quedan rectos)", () => {
    render(
      <DoodleLink href="/x" tilt={-1}>
        X
      </DoodleLink>,
    );
    expect(screen.getByRole("link").className).toContain("motion-safe:-rotate-2");
  });

  it("tilt 0 no aplica rotación", () => {
    render(<DoodleLink href="/x">X</DoodleLink>);
    expect(screen.getByRole("link").className).not.toContain("rotate-");
  });
});