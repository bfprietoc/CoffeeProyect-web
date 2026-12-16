// Espejo de internal/service/checkout_service.go (backend CoffeeProyect)

export interface ValidationItem {
  coffee_id: string;
  coffee_name: string;
  quantity: number; // RequestedQty en el backend
  stock_bags: number;
  available: boolean;
}

export interface ValidationResult {
  items: ValidationItem[];
  total_cents: number;
  /**
   * Estimación del recargo de pasarela si el cliente paga por wompi
   (lo fija el backend; el desglose solo se muestra con ese canal elegido).
   */
  gateway_fee_cents?: number;
  currency: string;
  can_checkout: boolean;
}

/** Body de POST /orders. */
export interface PlaceOrderRequest {
  address_id: string;
  /**
   * Canal de pago elegido en el checkout. Opcional: el backend defaults a
   * "manual_whatsapp" (TTL 24 h) si se omite.
   */
  payment_channel?: import("./order").PaymentChannel;
  /**
   * Nota de molienda compuesta en el checkout (p. ej. "Molido (gruesa) —
   * Prensa francesa"). Opcional: el backend la guarda desde la migración 013.
   */
  grind_note?: string;
}
