import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/vue";
import userEvent from "@testing-library/user-event";
import Button from "@/components/Button.vue";

const mount = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  render(Button, { props, slots });

describe("Button", () => {
  it("renders its label and defaults to a non-submitting button", () => {
    mount({}, { default: "Guardar" });

    expect(screen.getByRole("button", { name: "Guardar" })).toHaveAttribute("type", "button");
  });

  it("emits the click with its event", async () => {
    const { emitted } = mount({}, { default: "Guardar" });

    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(emitted().click).toHaveLength(1);
  });

  it("respects the disabled state", async () => {
    const { emitted } = mount({ disabled: true }, { default: "Guardar" });

    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(emitted().click).toBeUndefined();
  });

  it("blocks interaction and announces itself while loading", () => {
    mount({ loading: true }, { default: "Guardando" });

    const button = screen.getByRole("button", { name: "Guardando" });

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("uses the accessible primary background, not the decorative green", () => {
    mount({ variant: "primary" }, { default: "Guardar" });

    expect(screen.getByRole("button", { name: "Guardar" })).toHaveClass("bg-action-solid");
  });

  it("exposes the danger variant", () => {
    mount({ variant: "danger" }, { default: "Eliminar" });

    expect(screen.getByRole("button", { name: "Eliminar" })).toHaveClass("bg-danger");
  });

  it("can fill its container", () => {
    mount({ block: true }, { default: "Guardar" });

    expect(screen.getByRole("button", { name: "Guardar" })).toHaveClass("w-full");
  });

  it.each([
    ["outline", "border-line"],
    ["ghost", "text-ink-muted"],
    ["danger-outline", "text-danger"],
    ["soft", "bg-action/10"],
    ["warning-soft", "bg-warning/10"],
  ])("maps the %s variant", (variant, expected) => {
    mount({ variant }, { default: "Guardar" });

    expect(screen.getByRole("button", { name: "Guardar" })).toHaveClass(expected);
  });

  it("announces a toggle state", () => {
    mount({ pressed: true }, { default: "Guardar" });

    expect(screen.getByRole("button", { name: "Guardar" })).toHaveAttribute("aria-pressed", "true");
  });

  it("can submit a form", () => {
    mount({ type: "submit" }, { default: "Guardar" });

    expect(screen.getByRole("button", { name: "Guardar" })).toHaveAttribute("type", "submit");
  });

  it("maps its sizes", () => {
    mount({ size: "sm" }, { default: "Guardar" });
    expect(screen.getByRole("button", { name: "Guardar" })).toHaveClass("text-xs");

    mount({ size: "lg" }, { default: "Guardar" });
    expect(screen.getAllByRole("button", { name: "Guardar" })[1]).toHaveClass("text-base");
  });
});
