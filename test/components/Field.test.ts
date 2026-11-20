import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/vue";
import { defineComponent } from "vue";
import Field from "@/components/Field.vue";

const Harness = defineComponent({
  components: { Field },
  props: {
    label: { type: String, default: "Monto" },
    inputId: { type: String, default: "" },
    hint: { type: String, default: "" },
    error: { type: String, default: "" },
    required: { type: Boolean, default: false },
  },
  template: `
    <Field :label="label" :input-id="inputId" :hint="hint" :error="error" :required="required">
      <template #default="{ id, describedBy, invalid, required: isRequired }">
        <input
          :id="id"
          :aria-describedby="describedBy"
          :aria-invalid="invalid ? 'true' : undefined"
          :required="isRequired" />
      </template>
    </Field>
  `,
});

const mount = (props: Record<string, unknown> = {}) => render(Harness, { props });

describe("Field", () => {
  it("associates the label with the control through the slot id", () => {
    mount();

    expect(screen.getByLabelText("Monto")).toBeInTheDocument();
  });

  it("describes the control with the hint", () => {
    mount({ hint: "Monto mensual" });

    const input = screen.getByLabelText("Monto");
    const hint = screen.getByText("Monto mensual");

    expect(input).toHaveAttribute("aria-describedby", hint.id);
  });

  it("marks the control invalid and announces the error", () => {
    mount({ error: "El monto es obligatorio" });

    const input = screen.getByLabelText("Monto");

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("El monto es obligatorio");
  });

  it("shows the error instead of the hint", () => {
    mount({ hint: "Monto mensual", error: "El monto es obligatorio" });

    expect(screen.queryByText("Monto mensual")).toBeNull();
  });

  it("marks required fields visually and on the control", () => {
    mount({ required: true });

    expect(screen.getByLabelText(/Monto/)).toBeRequired();
  });

  it("can omit the label and let the control name itself", () => {
    mount({ label: "" });

    expect(screen.queryByText("Monto")).toBeNull();
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("accepts an explicit id instead of generating one", () => {
    mount({ inputId: "monto-1" });

    expect(screen.getByLabelText("Monto")).toHaveAttribute("id", "monto-1");
  });

  it("does not describe the control when there is no hint or error", () => {
    mount();

    expect(screen.getByLabelText("Monto")).not.toHaveAttribute("aria-describedby");
  });
});
