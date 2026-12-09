import { Badge } from "@/components/ui/badge";

/** Estado de stock: agotado / pocas unidades / disponible (estilo ficha mural). */
export function StockBadge({
  available,
  stockBags,
}: {
  available: boolean;
  stockBags: number;
}) {
  if (!available) {
    return (
      <Badge variant="destructive" className="border-2 border-foreground font-mono text-[10px] uppercase">
        Agotado
      </Badge>
    );
  }
  if (stockBags <= 5) {
    return (
      <Badge variant="secondary" className="border-2 border-foreground bg-zine-pink/20 font-mono text-[10px] uppercase">
        Quedan {stockBags}
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-2 border-foreground font-mono text-[10px] uppercase">
      Disponible
    </Badge>
  );
}
