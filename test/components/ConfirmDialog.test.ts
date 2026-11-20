import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/vue";
import userEvent from "@testing-library/user-event";
import { nextTick } from "vue";
import ConfirmDialog from "@/components/ConfirmDialog.vue";

const mount = (props: Record<string, unknown> = {}) =>
  render(ConfirmDialog, {
    props: {
      modelValue: true,
      title: "Eliminar categoría",
      message: "Esta acción no se puede deshacer.",
      confirmText: "Sí, eliminar",
      ...props,
    },
  });

const confirmButton = () => screen.getByRole("button", { name: "Sí, eliminar" });
const cancelButton = () => screen.getByRole("button", { name: "Cancelar" });

describe("ConfirmDialog", () => {
  it("names the destructive action and explains the consequence", () => {
    mount();

    expect(screen.getByRole("heading", { name: "Eliminar categoría" })).toBeInTheDocument();
    expect(screen.getByText("Esta acción no se puede deshacer.")).toBeInTheDocument();
  });

  it("does not render while closed", () => {
    mount({ modelValue: false });

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("asks the parent to confirm", async () => {
    const { emitted } = mount();

    await userEvent.click(confirmButton());

    expect(emitted().confirm).toHaveLength(1);
  });

  it("closes and reports a cancellation", async () => {
    const { emitted } = mount();

    await userEvent.click(cancelButton());
    await nextTick();

    expect(emitted().cancel).toHaveLength(1);
    expect(emitted()["update:modelValue"]).toEqual([[false]]);
  });

  it("blocks both actions while the confirmation is running", () => {
    mount({ loading: true });

    expect(confirmButton()).toBeDisabled();
    expect(cancelButton()).toBeDisabled();
  });

  it("does not cancel while the confirmation is running", async () => {
    const { emitted } = mount({ loading: true });

    await userEvent.click(cancelButton());

    expect(emitted().cancel).toBeUndefined();
    expect(emitted()["update:modelValue"]).toBeUndefined();
  });

  it("uses the danger tone by default and the primary tone on request", () => {
    const danger = mount();
    expect(confirmButton()).toHaveClass("bg-danger");
    danger.unmount();

    mount({ tone: "primary", confirmText: "Sí, continuar" });
    expect(screen.getByRole("button", { name: "Sí, continuar" })).toHaveClass("bg-action-solid");
  });
});
