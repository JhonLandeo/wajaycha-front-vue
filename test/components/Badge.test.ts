import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/vue";
import Badge from "@/components/Badge.vue";

const mount = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  render(Badge, { props, slots });

describe("Badge", () => {
  it("renders its slot", () => {
    mount({}, { default: "Excedido" });

    expect(screen.getByText("Excedido")).toBeInTheDocument();
  });

  it.each([
    ["neutral", "bg-surface-hover"],
    ["success", "bg-success/10"],
    ["warning", "bg-warning/10"],
    ["danger", "bg-danger/10"],
    ["info", "bg-info/10"],
    ["ai", "bg-ai/10"],
  ])("maps %s to %s", (variant, expected) => {
    mount({ variant }, { default: "Etiqueta" });

    expect(screen.getByText("Etiqueta")).toHaveClass(expected);
  });

  it("uses the compact token size by default", () => {
    mount({}, { default: "Etiqueta" });

    expect(screen.getByText("Etiqueta")).toHaveClass("text-2xs");
  });
});
