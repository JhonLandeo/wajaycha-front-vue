import { onMounted } from "vue";
import { useMenuPlanState } from "./useMenuPlanState";
import { useMenuPreview } from "./useMenuPreview";
import { useMenuSchedule } from "./useMenuSchedule";

/** Composition root of the menu screen: plan, preview and schedule. */
export function useMenuView() {
    const plan = useMenuPlanState();

    const preview = useMenuPreview({
        menu: plan.menu,
        weekStart: plan.weekStart,
        visibleDays: plan.visibleDays,
        weekIsPast: plan.weekIsPast,
        suggestionVisible: plan.suggestionVisible,
        load: plan.load
    });

    const schedule = useMenuSchedule({
        menu: plan.menu,
        weekStart: plan.weekStart,
        selectedDate: plan.selectedDate,
        visibleDays: plan.visibleDays,
        allPlanDays: plan.allPlanDays,
        activeMealTypes: plan.activeMealTypes,
        weekRangeLabel: plan.weekRangeLabel,
        entryFor: plan.entryFor,
        entryTitle: plan.entryTitle,
        entryDrinkTitle: plan.entryDrinkTitle,
        load: plan.load,
        preview: preview.preview,
        swapPreviewDays: preview.swapPreviewDays,
        movePreviewMeal: preview.movePreviewMeal
    });

    onMounted(async () => {
        await plan.load();
        if (plan.route.query.budget === "1") {
            schedule.openBudget();
        }
    });

    return { ...plan, ...preview, ...schedule };
}
