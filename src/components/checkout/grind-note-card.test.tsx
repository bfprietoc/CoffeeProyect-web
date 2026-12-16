import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { GRIND_METHODS, GrindNoteCard, composeGrindNote } from "./grind-note-card";

describe("composeGrindNote", () => {
  it("en grano entero sin extra", () => {
    expect(composeGrindNote("bean", "", "")).toBe("Grano entero");
  });

  it("molido con método incluye molienda sugerida y método", () => {
    expect(composeGrindNote("ground", "prensa", "")).toBe(
      "Molido (gruesa) — Prensa francesa",
    );
  });

  it("el extra se añade al final", () => {
    expect(composeGrindNote("bean", "", "tueste medio")).toBe(
      "Grano entero — tueste medio",
    );
  });

  it("nunca supera 200 runas (límite del backend)", () => {
    expect(composeGrindNote("ground", "drip", "x".repeat(400)).length).toBeLessThanOrEqual(200);
  });

  it("la tabla cubre los métodos del plan", () => {
    expect(GRIND_METHODS.map((m) => m.id)).toEqual([
      "espresso",
      "moka",
      "drip",
      "pourover",
      "prensa",
      "coldbrew",
    ]);
  });
});

describe("GrindNoteCard", () => {
  it("por defecto es grano entero y notifica la nota compuesta", () => {
    const onNoteChange = vi.fn();
    render(<GrindNoteCard onNoteChange={onNoteChange} />);

    expect(screen.getByTestId("grind-composed")).toHaveTextContent("Grano entero");
    expect(onNoteChange).toHaveBeenCalledWith("Grano entero");
  });

  it("al pasar a molido muestra el selector y la molienda sugerida", async () => {
    const user = userEvent.setup();
    render(<GrindNoteCard onNoteChange={() => {}} />);

    await user.click(screen.getByTestId("grind-form-ground"));
    expect(screen.getByTestId("grind-method")).toBeInTheDocument();

    await user.selectOptions(screen.getByTestId("grind-method"), "prensa");
    expect(screen.getByTestId("grind-suggestion")).toHaveTextContent("gruesa");
    expect(screen.getByTestId("grind-composed")).toHaveTextContent(
      "Molido (gruesa) — Prensa francesa",
    );
  });

  it("el extra opcional entra en la nota compuesta", async () => {
    const user = userEvent.setup();
    render(<GrindNoteCard onNoteChange={() => {}} />);

    await user.type(screen.getByTestId("grind-extra"), "un poco más gruesa");
    expect(screen.getByTestId("grind-composed")).toHaveTextContent(
      "Grano entero — un poco más gruesa",
    );
  });
});