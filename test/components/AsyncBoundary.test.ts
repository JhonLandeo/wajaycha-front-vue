import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/vue";
import userEvent from "@testing-library/user-event";
import AsyncBoundary from "@/components/AsyncBoundary.vue";

const mount = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  render(AsyncBoundary, { props, slots });

describe("AsyncBoundary", () => {
  it("renders the content when there is nothing to report", () => {
    mount({}, { default: "<p>Contenido</p>" });

    expect(screen.getByText("Contenido")).toBeInTheDocument();
  });

  it("replaces the content with a loading status", () => {
    mount({ loading: true }, { default: "<p>Contenido</p>" });

    expect(screen.getByRole("status")).toHaveTextContent("Cargando...");
    expect(screen.queryByText("Contenido")).toBeNull();
  });

  it("shows the error and offers a retry", async () => {
    const { emitted } = mount({ error: "La red falló" });

    expect(screen.getByRole("alert")).toHaveTextContent("La red falló");

    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(emitted().retry).toHaveLength(1);
  });

  it("shows the empty state", () => {
    mount({ empty: true, emptyTitle: "Nada todavía" });

    expect(screen.getByText("Nada todavía")).toBeInTheDocument();
  });

  it("lets the parent replace each state", () => {
    mount(
      { loading: true },
      { loading: "<p>Cargando otra cosa</p>" },
    );

    expect(screen.getByText("Cargando otra cosa")).toBeInTheDocument();
  });
});
