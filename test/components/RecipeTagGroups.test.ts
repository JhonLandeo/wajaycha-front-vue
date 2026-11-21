import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/vue";
import userEvent from "@testing-library/user-event";
import RecipeTagGroups from "@/views/shopping/components/RecipeTagGroups.vue";

const mount = (props: Record<string, unknown> = {}) =>
  render(RecipeTagGroups, {
    props: {
      cuisine: "peruvian",
      course: "main",
      equipment: [],
      dietTags: [],
      mealTypes: ["lunch"],
      ...props,
    },
  });

describe("RecipeTagGroups", () => {
  it("renders the five groups", () => {
    mount();

    for (const heading of ["Cocina", "Tipo", "Equipamiento", "Dieta", "Comidas"]) {
      expect(screen.getAllByText(heading).length).toBeGreaterThan(0);
    }
  });

  it("emits the cuisine and course selected", async () => {
    const { emitted } = mount();

    await userEvent.click(screen.getByRole("button", { name: "Internacional" }));
    await userEvent.click(screen.getByRole("button", { name: "Bebida" }));

    expect(emitted()["update:cuisine"]).toEqual([["international"]]);
    expect(emitted()["update:course"]).toEqual([["drink"]]);
  });

  it("toggles equipment, diet and meals", async () => {
    const { emitted } = mount();

    await userEvent.click(screen.getByRole("button", { name: "Horno" }));
    await userEvent.click(screen.getByRole("button", { name: "Vegano" }));
    await userEvent.click(screen.getByRole("button", { name: "Cena" }));

    expect(emitted()["toggle-equipment"]).toEqual([["oven"]]);
    expect(emitted()["toggle-diet"]).toEqual([["vegan"]]);
    expect(emitted()["toggle-meal"]).toEqual([["dinner"]]);
  });

  it("shows the meal types error", () => {
    mount({ mealTypesError: "Elige al menos una comida." });

    expect(screen.getByText("Elige al menos una comida.")).toBeInTheDocument();
  });
});
