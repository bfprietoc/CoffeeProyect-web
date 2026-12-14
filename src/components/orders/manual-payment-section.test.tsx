import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ManualPaymentSection } from "@/components/orders/manual-payment-section";
import type { Order } from "@/lib/types";

const baseOrder: Order = {
  id: "d0000000-0000-0000-0000-0000000000c1",
  user_id: "u1",
  items: [],
  shipping_street: "St",
  shipping_city: "Medellín",
  shipping_department: "Antioquia",
  shipping_country: "CO",
  total_cents: 5500000,
  currency: "COP",
  status: "confirmed",
  payment_status: "pending",
  payment_channel: "manual_whatsapp",
  created_at: "2026-12-14T00:00:00Z",
  updated_at: "2026-12-14T00:00:00Z",
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("ManualPaymentSection", () => {
  it("no renderiza nada sin número de WhatsApp configurado", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "");
    render(<ManualPaymentSection order={baseOrder} />);
    expect(screen.queryByTestId("manual-payment-section")).toBeNull();
  });

  it("renderiza el link de WhatsApp para una orden pendiente del canal manual", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "573001234567");
    render(<ManualPaymentSection order={baseOrder} />);
    expect(screen.getByTestId("manual-payment-section")).toBeTruthy();
    const link = screen.getByTestId("whatsapp-link");
    expect(link.getAttribute("href")).toContain("wa.me/573001234567");
  });

  it("no renderiza si la orden ya está pagada", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "573001234567");
    render(<ManualPaymentSection order={{ ...baseOrder, payment_status: "paid" }} />);
    expect(screen.queryByTestId("manual-payment-section")).toBeNull();
  });

  it("no renderiza si la orden está cancelada", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "573001234567");
    render(<ManualPaymentSection order={{ ...baseOrder, status: "cancelled" }} />);
    expect(screen.queryByTestId("manual-payment-section")).toBeNull();
  });
});