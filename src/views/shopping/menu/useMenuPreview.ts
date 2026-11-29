import { computed, ref } from "vue";
import type { ComputedRef, Ref } from "vue";
import { useToast } from "vue-toastification";
import { useMenuChat } from "@/composables/useMenuChat";
import { usePreviewChat } from "@/composables/usePreviewChat";
import MealPlanRepository from "@/repositories/MealPlanRepository";
import type { IMealPlan, IRecipe, MealType } from "@/interfaces/IShopping";
import { MEALS, type MenuDay } from "./menuConstants";

// Cada "Sugerir" avanza la rotación para que los huecos vacíos no devuelvan
// siempre las mismas recetas. La primera propuesta sigue eligiendo la mejor.
let suggestionVariation = 0;

interface PreviewContext {
    menu: Ref<IMealPlan | null>;
    weekStart: Ref<string>;
    visibleDays: ComputedRef<MenuDay[]>;
    weekIsPast: ComputedRef<boolean>;
    suggestionVisible: Ref<boolean>;
    load: () => Promise<void>;
}

/**
 * Suggestion, preview, recipe picker and both chats (the saved menu and the
 * proposal). It edits only the preview value; nothing is persisted until
 * `applyPreview`.
 */
export function useMenuPreview(context: PreviewContext) {
    const toast = useToast();

    const suggesting = ref(false);
    const preview = ref<IMealPlan | null>(null);
    const previewSource = ref<"ai" | "fallback">("fallback");
    const previewOpen = ref(false);
    const applyingPreview = ref(false);
    const previewError = ref<string | null>(null);
    const previewAlternativeLoading = ref<string | null>(null);
    const pickerOpen = ref(false);
    const pickerDate = ref("");
    const pickerMeal = ref<MealType>("lunch");
    const pickerMealLabel = computed(() =>
        MEALS.find((meal) => meal.value === pickerMeal.value)?.label ?? ""
    );
    const chatOpen = ref(false);

    const {
        messages: previewChatMessages,
        sending: previewChatSending,
        error: previewChatError,
        send: sendPreviewChat,
        reset: resetPreviewChat
    } = usePreviewChat();

    const {
        messages: chatMessages,
        preview: chatPreview,
        hasPending: chatHasPending,
        loading: chatLoading,
        sending: chatSending,
        applying: chatApplying,
        error: chatError,
        load: loadChat,
        send: sendChat,
        apply: applyChat
    } = useMenuChat(async () => {
        await context.load();
    });

    const openChat = async () => {
        chatOpen.value = true;
        await loadChat(context.weekStart.value);
    };

    const handleChatSend = (text: string) => sendChat(context.weekStart.value, text);
    const handleChatApply = () => applyChat(context.weekStart.value);

    const suggestWeek = async () => {
        if (suggesting.value) return;

        if (context.weekIsPast.value) {
            toast.warning("Esa semana ya pasó.");
            return;
        }

        if (context.visibleDays.value.length === 0) {
            toast.warning("No quedan días por planificar en esta semana.");
            return;
        }

        suggesting.value = true;
        context.suggestionVisible.value = false;
        previewError.value = null;

        try {
            const variation = suggestionVariation;
            suggestionVariation += 1;
            const response = await MealPlanRepository.previewSuggestion(context.weekStart.value, variation);
            preview.value = response.data.data;
            previewSource.value = response.data.source;
            previewOpen.value = true;
            previewAlternativeLoading.value = null;
            resetPreviewChat();

            if (response.data.source === "fallback") {
                toast.warning("La IA no respondió; la propuesta usa tu recetario.");
            }
        } catch {
            toast.error("No pudimos sugerir la semana");
        } finally {
            suggesting.value = false;
        }
    };

    const openRecipePicker = (date: string, meal: MealType) => {
        if (!preview.value) return;

        pickerDate.value = date;
        pickerMeal.value = meal;
        pickerOpen.value = true;
    };

    const selectPreviewRecipe = (recipe: IRecipe) => {
        if (!preview.value) return;

        const date = pickerDate.value;
        const meal = pickerMeal.value;
        const current = preview.value.entries.find((entry) => entry.plan_date === date && entry.meal_type === meal);
        const oldId = current?.id ?? null;
        const servings = preview.value.settings.household_size;
        const keepDrink = current?.drink_recipe_id != null
            && current.drink_recipe != null
            && current.drink_recipe.meal_types.includes(meal)
            && current.drink_recipe.course === "drink";
        const mealLabel = MEALS.find((option) => option.value === meal)?.label ?? "";

        const nutrition = recipe.nutrition === undefined
            ? undefined
            : {
                calories_kcal: Math.round(recipe.nutrition.calories_kcal * servings),
                protein_g: Math.round(recipe.nutrition.protein_g * servings * 10) / 10,
                carbs_g: Math.round(recipe.nutrition.carbs_g * servings * 10) / 10,
                fat_g: Math.round(recipe.nutrition.fat_g * servings * 10) / 10,
                is_complete: recipe.nutrition.is_complete,
                missing: recipe.nutrition.missing
            };

        preview.value.entries = preview.value.entries.filter((entry) => {
            if (entry.plan_date === date && entry.meal_type === meal) return false;
            if (oldId !== null && entry.leftover_of_entry_id === oldId) return false;
            return true;
        });
        preview.value.entries = [
            ...preview.value.entries,
            {
                id: oldId ?? -1 * (preview.value.entries.length + 1),
                plan_date: date,
                meal_type: meal,
                meal_type_label: mealLabel,
                kind: "recipe",
                kind_label: "Receta",
                status: "planned",
                status_label: "Pendiente",
                recipe_id: recipe.id,
                recipe,
                drink_recipe_id: keepDrink ? current?.drink_recipe_id ?? null : null,
                drink_recipe: keepDrink ? current?.drink_recipe ?? null : null,
                servings,
                cook_servings: servings,
                leftover_of_entry_id: null,
                leftover_from: null,
                nutrition,
                notes: null
            }
        ];
        pickerOpen.value = false;
        toast.success("Plato elegido");
    };

    const cancelPreview = () => {
        previewOpen.value = false;
        pickerOpen.value = false;
        preview.value = null;
        previewError.value = null;
        previewAlternativeLoading.value = null;
        resetPreviewChat();
    };

    const handlePreviewAlternative = async (date: string, meal: MealType) => {
        if (!preview.value || previewAlternativeLoading.value !== null) return;

        const key = `${date}|${meal}`;
        previewAlternativeLoading.value = key;

        try {
            const { data } = await MealPlanRepository.suggestAlternative(
                context.weekStart.value,
                date,
                meal,
                preview.value.entries
            );
            const replacement = data.data;
            const old = preview.value.entries.find((entry) => entry.plan_date === date && entry.meal_type === meal);
            const oldId = old?.id ?? null;

            preview.value.entries = preview.value.entries.filter((entry) => {
                if (entry.plan_date === date && entry.meal_type === meal) return false;
                if (oldId !== null && entry.leftover_of_entry_id === oldId) return false;
                return true;
            });
            preview.value.entries = [...preview.value.entries, replacement];
            toast.success("Otra opción lista");
        } catch {
            toast.error("No pudimos proponer otra opción para esa comida");
        } finally {
            previewAlternativeLoading.value = null;
        }
    };

    const handlePreviewChat = async (text: string) => {
        if (!preview.value) return;

        const updated = await sendPreviewChat(context.weekStart.value, text, preview.value.entries);

        if (updated) {
            preview.value.entries = updated;
        }
    };

    const removePreviewEntry = (id: number) => {
        if (!preview.value) return;

        const removed = new Set<number>([id]);
        preview.value.entries = preview.value.entries.filter((entry) => {
            if (removed.has(entry.id)) return false;
            if (entry.leftover_of_entry_id !== null && removed.has(entry.leftover_of_entry_id)) {
                removed.add(entry.id);
                return false;
            }
            return true;
        });
    };

    const clearPreviewDay = (date: string) => {
        if (!preview.value) return;

        const removed = new Set(
            preview.value.entries.filter((entry) => entry.plan_date === date).map((entry) => entry.id)
        );
        preview.value.entries = preview.value.entries.filter((entry) => {
            if (removed.has(entry.id)) return false;
            if (entry.leftover_of_entry_id !== null && removed.has(entry.leftover_of_entry_id)) {
                removed.add(entry.id);
                return false;
            }
            return true;
        });
    };

    const clearPreviewWeek = () => {
        if (!preview.value) return;
        preview.value.entries = [];
    };

    const applyPreview = async () => {
        if (!preview.value || applyingPreview.value) return;

        applyingPreview.value = true;
        previewError.value = null;

        try {
            await MealPlanRepository.applySuggestion(context.weekStart.value, preview.value.entries);
            previewOpen.value = false;
            pickerOpen.value = false;
            preview.value = null;
            previewAlternativeLoading.value = null;
            resetPreviewChat();
            context.suggestionVisible.value = true;
            toast.success("Menú actualizado");
            await context.load();
        } catch {
            previewError.value = "No pudimos aplicar la propuesta. Revisa las recetas o vuelve a sugerir.";
        } finally {
            applyingPreview.value = false;
        }
    };

    const swapPreviewDays = (dateA: string, dateB: string): boolean => {
        if (!preview.value || dateA === dateB) return false;

        const affected = preview.value.entries.filter((entry) => entry.plan_date === dateA || entry.plan_date === dateB);
        const ids = new Set(affected.map((entry) => entry.id));
        const byId = new Map(preview.value.entries.map((entry) => [entry.id, entry]));

        if (affected.some((entry) => entry.status !== "planned")) {
            return false;
        }

        // Las sobras del mismo día viajan con su origen; una sobra que apunta a
        // una comida fuera del par, o a la otra fecha, rompería el orden.
        for (const entry of affected) {
            if (entry.kind !== "leftover") continue;

            const source = entry.leftover_of_entry_id === null ? undefined : byId.get(entry.leftover_of_entry_id);

            if (source === undefined || !ids.has(source.id) || source.plan_date !== entry.plan_date) {
                return false;
            }
        }

        if (preview.value.entries.some((entry) => entry.kind === "leftover"
            && entry.leftover_of_entry_id !== null
            && ids.has(entry.leftover_of_entry_id)
            && !ids.has(entry.id))) {
            return false;
        }

        preview.value.entries = preview.value.entries.map((entry) => {
            if (entry.plan_date === dateA) return { ...entry, plan_date: dateB };
            if (entry.plan_date === dateB) return { ...entry, plan_date: dateA };
            return entry;
        });

        return true;
    };

    const movePreviewMeal = (sourceDate: string, targetDate: string, meal: MealType): boolean => {
        if (!preview.value || sourceDate === targetDate) return false;

        const source = preview.value.entries.find((entry) => entry.plan_date === sourceDate && entry.meal_type === meal);
        const target = preview.value.entries.find((entry) => entry.plan_date === targetDate && entry.meal_type === meal);

        if (source === undefined || source.kind === "leftover" || source.status !== "planned") {
            return false;
        }

        if (target !== undefined && (target.kind === "leftover" || target.status !== "planned")) {
            return false;
        }

        const ids = new Set([source.id, ...(target === undefined ? [] : [target.id])]);

        if (preview.value.entries.some((entry) => entry.kind === "leftover"
            && (ids.has(entry.id) || (entry.leftover_of_entry_id !== null && ids.has(entry.leftover_of_entry_id))))) {
            return false;
        }

        preview.value.entries = preview.value.entries.map((entry) => {
            if (entry.id === source.id) return { ...entry, plan_date: targetDate };
            if (target !== undefined && entry.id === target.id) return { ...entry, plan_date: sourceDate };
            return entry;
        });

        return true;
    };

    const handlePreviewSwapDay = (dateA: string, dateB: string) => {
        if (swapPreviewDays(dateA, dateB)) {
            toast.success("Días intercambiados");
        } else {
            toast.error("No puedes intercambiar días con comidas marcadas o sobras.");
        }
    };

    const handlePreviewMoveMeal = (sourceDate: string, targetDate: string, meal: MealType) => {
        if (movePreviewMeal(sourceDate, targetDate, meal)) {
            toast.success("Comida movida");
        } else {
            toast.error("No puedes mover esa comida: revisa estados o sobras.");
        }
    };

    return {
        suggesting,
        preview,
        previewSource,
        previewOpen,
        applyingPreview,
        previewError,
        previewAlternativeLoading,
        pickerOpen,
        pickerDate,
        pickerMeal,
        pickerMealLabel,
        chatOpen,
        previewChatMessages,
        previewChatSending,
        previewChatError,
        chatMessages,
        chatPreview,
        chatHasPending,
        chatLoading,
        chatSending,
        chatApplying,
        chatError,
        openChat,
        handleChatSend,
        handleChatApply,
        suggestWeek,
        openRecipePicker,
        selectPreviewRecipe,
        cancelPreview,
        handlePreviewAlternative,
        handlePreviewChat,
        removePreviewEntry,
        clearPreviewDay,
        clearPreviewWeek,
        applyPreview,
        swapPreviewDays,
        movePreviewMeal,
        handlePreviewSwapDay,
        handlePreviewMoveMeal
    };
}
