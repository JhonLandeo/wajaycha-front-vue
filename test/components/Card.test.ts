import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/vue";
import Card from "@/components/Card.vue";

const mount = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  render(Card, { props, slots });

describe("Card", () => {
  it("renders its content", () => {
    mount({}, { default: "Contenido" });

    expect(screen.getByText("Contenido")).toBeInTheDocument();
  });

  it("uses the surface and line tokens", () => {
    mount({}, { default: "Contenido" });

    expect(screen.getByText("Contenido")).toHaveClass("bg-surface", "border-line-soft");
  });

  it("supports the large radius", () => {
    mount({ size: "lg" }, { default: "Contenido" });

    expect(screen.getByText("Contenido")).toHaveClass("rounded-3xl");
  });

  it("adds padding only when asked", () => {
    mount({ padding: "md" }, { default: "Contenido" });

    expect(screen.getByText("Contenido")).toHaveClass("p-4");
  });

  it("can render as a semantic element", () => {
    mount({ as: "article" }, { default: "Contenido" });

    expect(screen.getByText("Contenido").tagName).toBe("ARTICLE");
  });
});
