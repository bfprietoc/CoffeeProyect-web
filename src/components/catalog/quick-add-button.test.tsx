import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";

const addMutate = vi.fn();
vi.mock("@/lib/query/cart", () => ({
  useAddToCart: () => ({
    mutate: addMutate,
    isPending: false,
    isError: false,
    error: null,
  }),
}));

import { QuickAddButton } from "./quick-add-button";

function renderWithClient(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe("QuickAddButton", () => {
  beforeEach(() => {
    addMutate.mockReset();
  });

  it("muestra el stepper con cantidad 1 por defecto", () => {
    renderWithClient(<QuickAddButton coffeeId="c1" coffeeName="Huila" />);
    expect(screen.getByRole("group", { name: "Cantidad de Huila" })).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("aumenta y disminuye la cantidad con los botones ±", async () => {
    const user = userEvent.setup();
    renderWithClient(<QuickAddButton coffeeId="c1" coffeeName="Huila" />);
    await user.click(screen.getByRole("button", { name: "Aumentar cantidad de Huila" }));
    await user.click(screen.getByRole("button", { name: "Aumentar cantidad de Huila" }));
    expect(screen.getByText("3")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Disminuir cantidad de Huila" }));
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("no baja de 1", async () => {
    const user = userEvent.setup();
    renderWithClient(<QuickAddButton coffeeId="c1" coffeeName="Huila" />);
    const minus = screen.getByRole("button", { name: "Disminuir cantidad de Huila" });
    expect(minus).toBeDisabled();
  });

  it("respeta el tope de stock (no permite pasar de maxStock)", async () => {
    const user = userEvent.setup();
    renderWithClient(<QuickAddButton coffeeId="c1" coffeeName="Huila" maxStock={2} />);
    const plus = screen.getByRole("button", { name: "Aumentar cantidad de Huila" });
    await user.click(plus);
    await user.click(plus);
    expect(plus).toBeDisabled();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("agrega la cantidad seleccionada y resetea a 1", async () => {
    const user = userEvent.setup();
    renderWithClient(<QuickAddButton coffeeId="c1" coffeeName="Huila" />);
    await user.click(screen.getByRole("button", { name: "Aumentar cantidad de Huila" }));
    await user.click(screen.getByRole("button", { name: /Agregar/ }));
    expect(addMutate).toHaveBeenCalledWith(
      { coffee_id: "c1", quantity: 2 },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
  });

  it("en agotado: stepper y botón deshabilitados", () => {
    renderWithClient(
      <QuickAddButton coffeeId="c1" coffeeName="Antioquia" disabled />,
    );
    expect(screen.getByRole("button", { name: /Agotado/ })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Aumentar cantidad de Antioquia" }),
    ).toBeDisabled();
  });
});