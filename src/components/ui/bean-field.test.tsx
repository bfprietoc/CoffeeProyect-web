import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BeanField } from "./bean-field";

describe("BeanField", () => {
  it("renderiza un canvas decorativo no interactivo", () => {
    const { container } = render(<BeanField />);
    const canvas = container.querySelector("canvas");
    expect(canvas).not.toBeNull();
    expect(canvas).toHaveAttribute("aria-hidden", "true");
    expect(canvas!.className).toContain("pointer-events-none");
    expect(canvas!.className).toContain("-z-10");
  });

  it("aplica la opacidad custom", () => {
    const { container } = render(<BeanField opacity={0.5} />);
    const canvas = container.querySelector("canvas") as HTMLCanvasElement;
    expect(canvas.style.opacity).toBe("0.5");
  });
});