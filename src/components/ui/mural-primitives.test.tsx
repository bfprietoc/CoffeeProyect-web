import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Sticker } from "./sticker";
import { Tape } from "./tape";
import { FichaCard, FichaStrip } from "./ficha-card";
import { HandNote } from "./hand-note";
import { Marquee } from "./marquee";

describe("Sticker", () => {
  it("renderiza el texto y es visible", () => {
    render(<Sticker>¡quedan 6!</Sticker>);
    expect(screen.getByText("¡quedan 6!")).toBeInTheDocument();
  });

  it("usa el tono por defecto (pink)", () => {
    render(<Sticker data-testid="s">x</Sticker>);
    expect(screen.getByTestId("s").className).toContain("bg-zine-pink");
  });

  it("acepta tone custom", () => {
    render(<Sticker tone="red" data-testid="s">agotado</Sticker>);
    expect(screen.getByTestId("s").className).toContain("bg-zine-red");
  });
});

describe("Tape", () => {
  it("es decorativo: aria-hidden", () => {
    render(<Tape data-testid="tape" />);
    expect(screen.getByTestId("tape")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("FichaCard + FichaStrip", () => {
  it("renderiza children y aplica sombra dura", () => {
    render(
      <FichaCard data-testid="card">
        <FichaStrip>
          <span>LOTE L-01</span>
        </FichaStrip>
        contenido
      </FichaCard>,
    );
    const card = screen.getByTestId("card");
    expect(card).toHaveTextContent("contenido");
    expect(card.className).toContain("shadow-hard");
    expect(screen.getByText("LOTE L-01")).toBeInTheDocument();
  });

  it("tilt aplica rotación solo en md+", () => {
    render(<FichaCard tilt={-1} data-testid="card" />);
    expect(screen.getByTestId("card").className).toContain("md:-rotate-");
  });

  it("tilt 0 no rota (solo hover reset)", () => {
    render(<FichaCard tilt={0} data-testid="card" />);
    const cn = screen.getByTestId("card").className;
    expect(cn).not.toContain("md:-rotate-");
    expect(cn).not.toContain("md:rotate-[");
  });
});

describe("HandNote", () => {
  it("es decorativo: aria-hidden", () => {
    render(<HandNote data-testid="hn">nota</HandNote>);
    expect(screen.getByTestId("hn")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Marquee", () => {
  it("duplica el contenido y marca la copia aria-hidden", () => {
    render(
      <Marquee>
        <span>CAFÉ FRESCO</span>
      </Marquee>,
    );
    const copies = screen.getAllByText("CAFÉ FRESCO");
    expect(copies).toHaveLength(2);
    expect(copies[1].closest("[aria-hidden]")).not.toBeNull();
  });

  it("respeta velocidad custom", () => {
    render(
      <Marquee speed={45} data-slot="marquee">
        <span>x</span>
      </Marquee>,
    );
    const track = document.querySelector("[data-slot='marquee'] > div");
    expect(track).toHaveStyle({ animationDuration: "45s" });
  });
});