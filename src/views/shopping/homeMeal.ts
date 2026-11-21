import type { IMealPlanEntry, MealType } from "@/interfaces/IShopping";

/** A meal of today as the Hoy screen presents it, planned or missing. */
export interface HomeMeal {
    value: MealType;
    label: string;
    entry: IMealPlanEntry | null;
    title: string;
    meta: string;
}
