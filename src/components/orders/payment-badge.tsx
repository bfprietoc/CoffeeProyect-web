import type { PaymentStatus } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

const PAYMENT_META: Record<
  PaymentStatus,
  { label: string; classes: string }
> = {
  pending: { label: "Pendiente", classes: "bg-zine-yellow text-foreground" },
  paid: { label: "Pagado", classes: "bg-zine-green text-white" },
  failed: { label: "Fallido", classes: "bg-zine-red text-white" },
};

/** Badge con la etiqueta en español del estado de pago de un pedido. */
export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const meta = PAYMENT_META[status] ?? PAYMENT_META.pending;
  return (
    <Badge
      variant="outline"
      className={`border-2 border-foreground font-mono text-[10px] uppercase ${meta.classes}`}
    >
      {meta.label}
    </Badge>
  );
}
