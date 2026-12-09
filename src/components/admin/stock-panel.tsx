"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api/client";
import { useAdminAdjustStock, useAdminStock } from "@/lib/query/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const dateFmt = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
});

const selectClasses =
  "h-9 w-full border-2 border-foreground bg-background px-2.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

interface StockPanelProps {
  coffeeId: string;
  coffeeName: string;
  onBack: () => void;
}

/**
 * Stock de un café (GET/PATCH /admin/coffees/{id}/stock): stock actual,
 * formulario de ajuste (add/subtract + nota) y listado de movimientos
 * (el backend los devuelve en DESC). Tras un ajuste se invalida la query
 * de stock y la lista de cafés (cambia `stock_bags`).
 */
export function StockPanel({ coffeeId, coffeeName, onBack }: StockPanelProps) {
  const stock = useAdminStock(coffeeId);
  const adjustStock = useAdminAdjustStock();

  const [operation, setOperation] = useState<"add" | "subtract">("add");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const quantityNum = Number.parseInt(quantity, 10);
  const isValid = Number.isInteger(quantityNum) && quantityNum > 0;

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid || adjustStock.isPending) return;
    setFeedback("");
    setErrorMessage("");
    try {
      const result = await adjustStock.mutateAsync({
        coffeeId,
        body: { operation, quantity: quantityNum, note: note.trim() },
      });
      setFeedback(
        `Stock ajustado: ${result.old_stock} → ${result.result_stock} bolsas.`,
      );
      setQuantity("");
      setNote("");
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? `${err.message} (HTTP ${err.status})`
          : "No se pudo ajustar el stock.",
      );
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl uppercase">Stock: {coffeeName}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Ajustes registrados como movimientos auditables.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={onBack}>
          ← Volver a cafés
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        {/* Ajuste */}
        <form onSubmit={handleAdjust} className="flex flex-col gap-3 self-start border-[2.5px] border-foreground bg-card p-4 shadow-hard-sm">
          <h3 className="font-display text-base uppercase">Ajustar stock</h3>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="stock-operation">Operación</Label>
            <select
              id="stock-operation"
              className={selectClasses}
              value={operation}
              onChange={(e) => setOperation(e.target.value as "add" | "subtract")}
            >
              <option value="add">Sumar (+)</option>
              <option value="subtract">Restar (−)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="stock-quantity">Cantidad (bolsas)</Label>
            <Input
              id="stock-quantity"
              type="number"
              min="1"
              step="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="stock-note">Nota (opcional)</Label>
            <Input
              id="stock-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Recepción de lote, ajuste de inventario…"
            />
          </div>

          {feedback && (
            <p aria-live="polite" className="text-sm font-medium text-muted-foreground">
              {feedback}
            </p>
          )}
          {errorMessage && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {errorMessage}
            </p>
          )}

          <Button type="submit" disabled={!isValid || adjustStock.isPending}>
            {adjustStock.isPending ? "Aplicando…" : "Aplicar ajuste"}
          </Button>
        </form>

        {/* Stock actual + movimientos */}
        <div className="flex flex-col gap-4">
          {stock.isPending ? (
            <div className="h-40 animate-pulse border-[2.5px] border-foreground/30 bg-muted" aria-busy />
          ) : stock.isError ? (
            <div className="border-2 border-foreground bg-card p-6 text-center">
              <p className="text-muted-foreground">No se pudo cargar el stock.</p>
              <Button variant="outline" className="mt-3" onClick={() => stock.refetch()}>
                Reintentar
              </Button>
            </div>
          ) : (
            <>
              <div className="border-[2.5px] border-foreground bg-card p-4 shadow-hard-sm">
                <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase">Stock actual</p>
                <p className="font-display text-3xl">
                  {stock.data.stock_bags}{" "}
                  <span className="text-base font-normal text-muted-foreground">
                    bolsas
                  </span>
                </p>
              </div>

              <div className="border-2 border-foreground">
                <h3 className="border-b-2 border-dashed border-foreground/30 px-4 py-3 font-display text-base uppercase">
                  Movimientos ({stock.data.movements.length})
                </h3>
                {stock.data.movements.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                    Sin movimientos todavía. El stock inicial del café no genera
                    movimiento.
                  </p>
                ) : (
                  <ul className="divide-y divide-foreground/20">
                    {stock.data.movements.map((m) => (
                      <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                        <span
                          className={`w-14 text-sm font-semibold tabular-nums ${
                            m.delta > 0 ? "text-emerald-600" : "text-destructive"
                          }`}
                        >
                          {m.delta > 0 ? `+${m.delta}` : m.delta}
                        </span>
                        <span className="text-sm tabular-nums text-muted-foreground">
                          → {m.result_stock}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm">
                          {m.note || <em className="text-muted-foreground">sin nota</em>}
                        </span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {dateFmt.format(new Date(m.created_at))}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
