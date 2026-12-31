import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { WhatsappFloat } from "./whatsapp-float";

const mockPathname = vi.fn(() => "/coffees");
vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname(),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  mockPathname.mockReturnValue("/coffees");
});

describe("WhatsappFloat", () => {
  it("renderiza el botón con link wa.me cuando hay número configurado", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "573001234567");
    render(<WhatsappFloat />);

    const link = screen.getByTestId("whatsapp-float");
    expect(link.getAttribute("href")).toMatch(
      /^https:\/\/wa\.me\/573001234567\?text=/,
    );
    expect(link).toHaveAttribute("aria-label", "Hablar con el tostador por WhatsApp");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("se oculta en checkout (durante el pago estorba)", () => {
    mockPathname.mockReturnValue("/checkout");
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "573001234567");
    render(<WhatsappFloat />);

    expect(screen.queryByTestId("whatsapp-float")).toBeNull();
  });

  it("se oculta cuando no hay número configurado", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "");
    render(<WhatsappFloat />);

    expect(screen.queryByTestId("whatsapp-float")).toBeNull();
  });
});