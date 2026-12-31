import { describe, it, expect, afterEach, vi } from "vitest";
import {
  buildWhatsAppGeneralLink,
  buildWhatsAppOrderLink,
  buildWhatsAppSupportLink,
  whatsappConfigured,
  whatsappNumber,
} from "@/lib/whatsapp";
import type { Order } from "@/lib/types";

const order: Order = {
  id: "d0000000-0000-0000-0000-0000000000c1",
  user_id: "u1",
  items: [
    {
      id: "i1",
      coffee_id: "c1",
      coffee_name: "Huila Natural Caturra",
      quantity: 2,
      unit_price_cents: 5500000,
      subtotal_cents: 11000000,
    },
  ],
  shipping_street: "St",
  shipping_city: "Medellín",
  shipping_department: "Antioquia",
  shipping_country: "CO",
  total_cents: 11000000,
  currency: "COP",
  status: "confirmed",
  payment_status: "pending",
  created_at: "2026-12-14T00:00:00Z",
  updated_at: "2026-12-14T00:00:00Z",
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("whatsapp", () => {
  it("sin número configurado no hay canal manual", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "");
    expect(whatsappConfigured()).toBe(false);
    expect(whatsappNumber()).toBe("");
  });

  it("con número configurado el canal manual existe", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "573001234567");
    expect(whatsappConfigured()).toBe(true);
  });

  it("arma el link wa.me con el resumen del pedido codificado", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "573001234567");
    const link = buildWhatsAppOrderLink(order);
    expect(link.startsWith("https://wa.me/573001234567?text=")).toBe(true);
    const text = decodeURIComponent(link.split("text=")[1]);
    expect(text).toContain("d0000000");
    expect(text).toContain("Huila Natural Caturra");
    expect(text).toContain("2×");
    // El mensaje deja claro que este canal no lleva recargo de pasarela.
    expect(text).toContain("transferencia");
    expect(text).toContain("sin recargo de pasarela");
  });
});
describe("whatsapp — consultas y soporte", () => {
  it("arma el link genérico para consultas sobre cafés", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "573001234567");
    const link = buildWhatsAppGeneralLink();
    expect(link.startsWith("https://wa.me/573001234567?text=")).toBe(true);
    expect(decodeURIComponent(link.split("text=")[1])).toContain("pregunta");
  });

  it("arma el link de soporte con el id del pedido", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "573001234567");
    const link = buildWhatsAppSupportLink("d0000000-0000-0000-0000-0000000000c1");
    expect(link.startsWith("https://wa.me/573001234567?text=")).toBe(true);
    expect(decodeURIComponent(link.split("text=")[1])).toContain("d0000000");
  });
});

describe("whatsapp — nota de molienda", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("incluye la nota cuando la orden la trae", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "573001234567");
    const link = buildWhatsAppOrderLink({
      ...order,
      grind_note: "Molido (gruesa) — Prensa francesa",
    });
    const text = decodeURIComponent(link.split("text=")[1]);
    expect(text).toContain("Molienda: Molido (gruesa) — Prensa francesa.");
  });

  it("no menciona molienda si la orden no la trae", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "573001234567");
    const text = decodeURIComponent(buildWhatsAppOrderLink(order).split("text=")[1]);
    expect(text).not.toContain("Molienda");
  });
});
