import { ref } from "vue";
import type { ComputedRef, Ref } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import { useFoodBudget } from "@/composables/useFoodBudget";
import MealPlanRepository from "@/repositories/MealPlanRepository";
import { validationErrorsOf } from "@/utils/apiErrors";
import { renderMenuImage } from "@/utils/menuImage";
import { shareOrDownload } from "@/utils/menuImageShare";
import { shareOnWhatsApp } from "@/utils/whatsappShare";
import type { IFoodBudgetPayload, IMealPlan, IMealPlanEntry, MealType } from "@/interfaces/IShopping";
import type { MenuDay } from "./menuConstants";
import { useMenuClear } from "./useMenuClear";

interface ScheduleContext {
    menu: Ref<IMealPlan | null>;
    weekStart: Ref<string>;
    selectedDate: Ref<string | null>;
    visibleDays: ComputedRef<MenuDay[]>;
    allPlanDays: ComputedRef<MenuDay[]>;
    activeMealTypes: ComputedRef<{ value: MealType; label: string }[]>;
    weekRangeLabel: ComputedRef<string>;
    entryFor: (date: string, meal: MealType) => IMealPlanEntry | null;
    entryTitle: (entry: IMealPlanEntry) => string;
    entryDrinkTitle: (entry: IMealPlanEntry) => string | null;
    load: () => Promise<void>;
    preview: Ref<IMealPlan | null>;
    swapPreviewDays: (dateA: string, dateB: string) => boolean;
    movePreviewMeal: (sourceDate: string, targetDate: string, meal: MealType) => boolean;
}

/**
 * Saved-week operations: swap, move, drag and drop, clearing, budget, sharing
 * and the actions sheet. The preview variants reuse the pure swap/move helpers
 * from `useMenuPreview`.
 */
export function useMenuSchedule(context: ScheduleContext) {
    const router = useRouter();
    const toast = useToast();

    const actionsOpen = ref(false);
    const budgetOpen = ref(false);
    const sharingImage = ref(false);
    const swapOpen = ref(false);
    const swapping = ref(false);
    const swapError = ref<string | null>(null);
    const swapDate = ref("");
    const moveMealOpen = ref(false);
    const moveMealSource = ref("");
    const moveMealType = ref<MealType>("lunch");
    const movingMeal = ref(false);
    const moveMealError = ref<string | null>(null);
    const moveMealScope = ref<"preview" | "saved">("saved");
    const swapScope = ref<"preview" | "saved">("saved");
    const savedDraggingMeal = ref<{ date: string; meal: MealType } | null>(null);
    const savedDraggingDay = ref<string | null>(null);
    const savedDragOver = ref<string | null>(null);

    const {
        budget,
        categories: budgetCategories,
        categoriesLoading: budgetCategoriesLoading,
        categoriesError: budgetCategoriesError,
        saving: savingBudget,
        loadCategories: loadBudgetCategories,
        save: saveFoodBudget
    } = useFoodBudget(async () => {});

    const {
        confirmClearOpen,
        clearing,
        clearTitle,
        clearMessage,
        requestClearWeek,
        requestClearDay,
        confirmClear
    } = useMenuClear({ weekStart: context.weekStart, load: context.load });

    const runAction = (action: () => void) => {
        actionsOpen.value = false;
        // La hoja de acciones libera su entrada de historial al desmontarse;
        // abrir otra capa en el mismo tick hace que ese `history.back()` se
        // lleve por delante la capa nueva. Dejar que el desmontaje termine
        // evita el parpadeo de una hoja que se abre y se cierra sola.
        window.setTimeout(action, 50);
    };

    const goToRecipes = () => router.push({ name: "shopping-recipes" });
    const goToHabitsPlan = () => router.push({ name: "shopping-compra", query: { sources: "habits" } });

    const openSwap = (date?: string) => {
        if (context.allPlanDays.value.length < 2) {
            toast.warning("Esta semana no tiene dos días activos para intercambiar.");
            return;
        }

        swapDate.value = date
            ?? context.selectedDate.value
            ?? context.visibleDays.value[0]?.date
            ?? context.allPlanDays.value[0]?.date
            ?? "";
        swapScope.value = "saved";
        swapError.value = null;
        swapOpen.value = true;
    };

    const openPreviewSwap = (date?: string) => {
        if (!context.preview.value) return;

        swapDate.value = date
            ?? context.selectedDate.value
            ?? context.visibleDays.value[0]?.date
            ?? context.allPlanDays.value[0]?.date
            ?? "";
        swapScope.value = "preview";
        swapError.value = null;
        swapOpen.value = true;
    };

    const handleSwap = async (dateA: string, dateB: string) => {
        if (swapping.value) return;

        if (swapScope.value === "preview" && context.preview.value) {
            if (context.swapPreviewDays(dateA, dateB)) {
                swapOpen.value = false;
                toast.success("Días intercambiados");
            } else {
                swapError.value = "No puedes intercambiar días con comidas marcadas o sobras.";
            }
            return;
        }

        swapping.value = true;
        swapError.value = null;

        try {
            await MealPlanRepository.swapDays(context.weekStart.value, dateA, dateB);
            swapOpen.value = false;
            toast.success("Días intercambiados");
            await context.load();
        } catch (e) {
            const fields = validationErrorsOf(e);
            swapError.value = Object.values(fields)[0] ?? "No pudimos intercambiar los días.";
        } finally {
            swapping.value = false;
        }
    };

    const openPreviewMoveMeal = (date: string, meal: MealType) => {
        moveMealScope.value = "preview";
        moveMealSource.value = date;
        moveMealType.value = meal;
        moveMealError.value = null;
        moveMealOpen.value = true;
    };

    const openSavedMoveMeal = () => {
        const date = context.selectedDate.value
            ?? context.visibleDays.value[0]?.date
            ?? context.allPlanDays.value[0]?.date
            ?? "";

        if (date === "") return;

        moveMealScope.value = "saved";
        moveMealSource.value = date;
        moveMealType.value = context.activeMealTypes.value[0]?.value ?? "lunch";
        moveMealError.value = null;
        moveMealOpen.value = true;
    };

    const handleMoveMeal = async (fromDate: string, toDate: string, meal: MealType) => {
        if (movingMeal.value) return;

        if (moveMealScope.value === "preview" && context.preview.value) {
            if (context.movePreviewMeal(fromDate, toDate, meal)) {
                moveMealOpen.value = false;
                toast.success("Comida movida");
            } else {
                moveMealError.value = "No puedes mover esa comida: revisa estados o sobras.";
            }
            return;
        }

        movingMeal.value = true;
        moveMealError.value = null;

        try {
            await MealPlanRepository.swapEntries(context.weekStart.value, fromDate, toDate, meal);
            moveMealOpen.value = false;
            toast.success("Comida movida");
            await context.load();
        } catch (e) {
            const fields = validationErrorsOf(e);
            moveMealError.value = Object.values(fields)[0] ?? "No pudimos mover la comida.";
        } finally {
            movingMeal.value = false;
        }
    };

    const startSavedMealDrag = (date: string, meal: MealType, event: DragEvent) => {
        event.stopPropagation();
        savedDraggingMeal.value = { date, meal };
        savedDraggingDay.value = null;
        event.dataTransfer?.setData("text/plain", `${date}|${meal}`);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
    };

    const dropSavedMeal = async (targetDate: string, meal: MealType) => {
        const source = savedDraggingMeal.value;
        clearSavedDrag();

        if (source === null || source.meal !== meal || source.date === targetDate) return;

        movingMeal.value = true;

        try {
            await MealPlanRepository.swapEntries(context.weekStart.value, source.date, targetDate, meal);
            toast.success("Comida movida");
            await context.load();
        } catch (e) {
            const fields = validationErrorsOf(e);
            toast.error(Object.values(fields)[0] ?? "No pudimos mover la comida.");
        } finally {
            movingMeal.value = false;
        }
    };

    const startSavedDayDrag = (date: string, event: DragEvent) => {
        event.stopPropagation();
        savedDraggingDay.value = date;
        savedDraggingMeal.value = null;
        event.dataTransfer?.setData("text/plain", date);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
    };

    const dropSavedDay = async (targetDate: string) => {
        const source = savedDraggingDay.value;
        clearSavedDrag();

        if (source === null || source === targetDate) return;

        swapping.value = true;

        try {
            await MealPlanRepository.swapDays(context.weekStart.value, source, targetDate);
            toast.success("Días intercambiados");
            await context.load();
        } catch (e) {
            const fields = validationErrorsOf(e);
            toast.error(Object.values(fields)[0] ?? "No pudimos intercambiar los días.");
        } finally {
            swapping.value = false;
        }
    };

    const clearSavedDrag = () => {
        savedDraggingMeal.value = null;
        savedDraggingDay.value = null;
        savedDragOver.value = null;
    };

    const openBudget = () => {
        budgetOpen.value = true;
        loadBudgetCategories();
    };

    const saveBudgetSettings = async (payload: IFoodBudgetPayload) => {
        if (await saveFoodBudget(payload)) {
            budgetOpen.value = false;
        }
    };

    const shareMenu = () => {
        if (!context.menu.value) return;

        const lines = [`Menú semanal · ${context.weekRangeLabel.value}`];

        for (const day of context.visibleDays.value) {
            lines.push("", `${day.label} ${day.shortDate}`);
            for (const meal of context.activeMealTypes.value) {
                const entry = context.entryFor(day.date, meal.value);
                const drink = entry ? context.entryDrinkTitle(entry) : null;
                lines.push(`${meal.label}: ${entry ? context.entryTitle(entry) : "Libre"}${drink ? ` + ${drink}` : ""}`);
            }
        }

        shareOnWhatsApp(lines.join("\n"));
    };

    const shareMenuImage = async () => {
        if (!context.menu.value || sharingImage.value) return;

        sharingImage.value = true;

        try {
            const blob = await renderMenuImage({
                title: "Menú semanal",
                subtitle: context.weekRangeLabel.value,
                days: context.visibleDays.value.map((day) => ({
                    label: day.label,
                    date: day.shortDate,
                    meals: context.activeMealTypes.value.map((meal) => {
                        const entry = context.entryFor(day.date, meal.value);
                        const drink = entry ? context.entryDrinkTitle(entry) : null;
                        return {
                            label: meal.label,
                            text: `${entry ? context.entryTitle(entry) : "Libre"}${drink ? ` + ${drink}` : ""}`
                        };
                    })
                })),
                footer: "Wajaycha · menú semanal"
            });

            const outcome = await shareOrDownload(blob, `menu-semanal-${context.weekStart.value}.png`);

            if (outcome === "downloaded") {
                toast.success("Imagen del menú descargada");
            }
        } catch {
            toast.error("No pudimos generar la imagen del menú");
        } finally {
            sharingImage.value = false;
        }
    };

    const openShoppingList = () => {
        router.push({ name: "shopping-compra", query: { week_start: context.weekStart.value, sources: "menu" } });
    };

    return {
        actionsOpen,
        budgetOpen,
        sharingImage,
        swapOpen,
        swapping,
        swapError,
        swapDate,
        moveMealOpen,
        moveMealSource,
        moveMealType,
        movingMeal,
        moveMealError,
        moveMealScope,
        swapScope,
        savedDraggingMeal,
        savedDraggingDay,
        savedDragOver,
        budget,
        budgetCategories,
        budgetCategoriesLoading,
        budgetCategoriesError,
        savingBudget,
        loadBudgetCategories,
        saveFoodBudget,
        confirmClearOpen,
        clearing,
        clearTitle,
        clearMessage,
        runAction,
        goToRecipes,
        goToHabitsPlan,
        openSwap,
        openPreviewSwap,
        handleSwap,
        openPreviewMoveMeal,
        openSavedMoveMeal,
        handleMoveMeal,
        startSavedMealDrag,
        dropSavedMeal,
        startSavedDayDrag,
        dropSavedDay,
        clearSavedDrag,
        requestClearWeek,
        requestClearDay,
        confirmClear,
        openBudget,
        saveBudgetSettings,
        shareMenu,
        shareMenuImage,
        openShoppingList
    };
}
