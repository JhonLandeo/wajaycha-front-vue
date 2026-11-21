import type { IMealPlanEntry } from "@/interfaces/IShopping";

export type MealEntryStatus = IMealPlanEntry["status"];
export type MealEntryKind = IMealPlanEntry["kind"];

/** The five states, in the order the execution screen presents them. */
export const MEAL_STATUS_OPTIONS: { value: MealEntryStatus; label: string }[] = [
    { value: "planned", label: "Pendiente" },
    { value: "cooked", label: "Cociné" },
    { value: "leftover", label: "Comí sobras" },
    { value: "ate_out", label: "Comí fuera" },
    { value: "skipped", label: "No cociné" }
];

/** The status a one-tap completion writes, according to what was planned. */
export const completeStatusFor = (kind: MealEntryKind): MealEntryStatus => {
    if (kind === "eat_out") return "ate_out";
    if (kind === "leftover") return "leftover";
    return "cooked";
};

/** The label of that one-tap completion. */
export const completeLabelFor = (kind: MealEntryKind): string => {
    if (kind === "eat_out") return "Comí fuera";
    if (kind === "leftover") return "Comí sobras";
    if (kind === "free") return "Comí";
    return "Cociné";
};

/** The badge tone each status uses, so two screens cannot disagree. */
export const badgeVariantFor = (
    status: MealEntryStatus | null | undefined
): "neutral" | "success" | "warning" | "info" | "danger" => {
    switch (status) {
        case "cooked":
            return "success";
        case "leftover":
            return "info";
        case "ate_out":
            return "warning";
        case "skipped":
            return "danger";
        default:
            return "neutral";
    }
};
