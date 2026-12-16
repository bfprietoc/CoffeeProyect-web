"use client";

import { useEffect, useMemo, useState } from "react";

/** Tabla de referencia (GRIND_NOTE_PLAN.md): método → molienda sugerida. */
export const GRIND_METHODS = [
  { id: "espresso", label: "Máquina de espresso", grind: "fina" },
  { id: "moka", label: "Moka italiana", grind: "media-fina" },
  { id: "drip", label: "Filtro de goteo / drip", grind: "media" },
  { id: "pourover", label: "Pour-over (V60, Chemex)", grind: "media-fina" },
  { id: "prensa", label: "Prensa francesa", grind: "gruesa" },
  { id: "coldbrew", label: "Cold brew", grind: "gruesa" },
] as const;

export type GrindForm = "bean" | "ground";

/** Compone forma + método + extra en la nota que viaja como `grind_note`. */
export function composeGrindNote(form: GrindForm, methodId: string, extra: string): string {
  const ex = extra.trim();
  if (form === "bean") {
    return (ex ? `Grano entero — ${ex}` : "Grano entero").slice(0, 200);
  }
  const method = GRIND_METHODS.find((m) => m.id === methodId);
  const parts = [`Molido${method ? ` (${method.grind})` : ""}`];
  if (method) parts.push(method.label);
  if (ex) parts.push(ex);
  return parts.join(" — ").slice(0, 200);
}

interface GrindNoteCardProps {
  /** Notifica la nota compuesta (vacía solo si el usuario la borra a mano). */
  onNoteChange: (note: string) => void;
}

/**
 * Tarjeta «Preparación y molienda» del checkout (GRIND_NOTE_PLAN.md):
 * en grano entero / molido + método de preparación (con la molienda sugerida
 * de la tabla) + precisión extra opcional. Compone el string final y lo
 * notifica al padre, que lo manda como `grind_note` al confirmar el pedido.
 */
export function GrindNoteCard({ onNoteChange }: GrindNoteCardProps) {
  const [form, setForm] = useState<GrindForm>("bean");
  const [methodId, setMethodId] = useState<string>("");
  const [extra, setExtra] = useState("");

  const composed = useMemo(() => composeGrindNote(form, methodId, extra), [form, methodId, extra]);
  const suggestion = form === "ground" ? GRIND_METHODS.find((m) => m.id === methodId)?.grind : undefined;

  useEffect(() => {
    onNoteChange(composed);
  }, [composed, onNoteChange]);

  return (
    <fieldset
      data-testid="grind-note-card"
      className="border-[2.5px] border-foreground bg-card p-4 shadow-hard-sm"
    >
      <legend className="px-1 font-display text-xl uppercase">Preparación y molienda</legend>

      <div className="mt-2 flex flex-wrap gap-2">
        {(["bean", "ground"] as const).map((f) => (
          <label
            key={f}
            className={`flex cursor-pointer items-center gap-2 border-[2.5px] px-3 py-2 text-sm transition-colors ${
              form === f ? "border-foreground bg-zine-green/10" : "border-foreground/30 hover:border-foreground"
            }`}
          >
            <input
              type="radio"
              name="grind-form"
              data-testid={`grind-form-${f}`}
              checked={form === f}
              onChange={() => setForm(f)}
            />
            {f === "bean" ? "En grano entero" : "Molido"}
          </label>
        ))}
      </div>

      {form === "ground" && (
        <div className="mt-3 flex flex-col gap-2">
          <label
            className="font-mono text-xs tracking-wider text-muted-foreground uppercase"
            htmlFor="grind-method"
          >
            Método de preparación
          </label>
          <select
            id="grind-method"
            data-testid="grind-method"
            value={methodId}
            onChange={(e) => setMethodId(e.target.value)}
            className="border-[2.5px] border-foreground bg-background p-2 text-sm"
          >
            <option value="">— Elige tu método —</option>
            {GRIND_METHODS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          {suggestion && (
            <p data-testid="grind-suggestion" className="text-sm">
              Molienda sugerida: <span className="font-bold">{suggestion}</span>
            </p>
          )}
        </div>
      )}

      <div className="mt-3">
        <label
          className="font-mono text-xs tracking-wider text-muted-foreground uppercase"
          htmlFor="grind-extra"
        >
          ¿Algo más? (opcional)
        </label>
        <textarea
          id="grind-extra"
          data-testid="grind-extra"
          value={extra}
          maxLength={150}
          rows={2}
          onChange={(e) => setExtra(e.target.value)}
          placeholder="p. ej. un poco más gruesa de lo habitual"
          className="mt-1 w-full border-[2.5px] border-foreground bg-background p-2 text-sm"
        />
      </div>

      <p className="mt-3 border-t-2 border-dashed border-foreground/30 pt-2 font-mono text-xs text-muted-foreground">
        Nota para el tostador:{" "}
        <span data-testid="grind-composed" className="text-foreground">
          {composed}
        </span>
      </p>
    </fieldset>
  );
}