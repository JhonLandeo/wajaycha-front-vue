import type { MealType } from "@/interfaces/IShopping";

export const MEALS: { value: MealType; label: string }[] = [
    { value: "breakfast", label: "Desayuno" },
    { value: "lunch", label: "Almuerzo" },
    { value: "dinner", label: "Cena" }
];

export const WEEKDAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
export const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];

export const WEEK_GRID_COLUMNS: Record<number, string> = {
    1: "grid-cols-1",
    2: "grid-cols-2",
    3: "grid-cols-3",
    4: "grid-cols-4",
    5: "grid-cols-5",
    6: "grid-cols-6",
    7: "grid-cols-7"
};

/** A plan day after applying the week's active weekdays. */
export interface MenuDay {
    date: string;
    weekday: number;
    label: string;
    shortDate: string;
}
