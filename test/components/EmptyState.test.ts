import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/vue";
import EmptyState from "@/components/EmptyState.vue";

const mount = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  render(EmptyState, {
    props: { title: "Sin datos", ...props },
    slots,
    global: { stubs: { OhVueIcon: true } },
  });

describe("EmptyState", () => {
  it("renders the title", () => {
    mount();

    expect(screen.getByText("Sin datos")).toBeInTheDocument();
  });

  it("renders the explanation when it exists", () => {
    mount({ description: "Crea el primero para empezar." });

    expect(screen.getByText("Crea el primero para empezar.")).toBeInTheDocument();
  });

  it("offers an action slot", () => {
    mount({}, { action: "<button>Crear</button>" });

    expect(screen.getByRole("button", { name: "Crear" })).toBeInTheDocument();
  });
});
