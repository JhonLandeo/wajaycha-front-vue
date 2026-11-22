import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import { useIsMobile } from "@/composables/useMediaQuery";
import MealPlanRepository from "@/repositories/MealPlanRepository";
import RecipeRepository from "@/repositories/RecipeRepository";
import { validationErrorsOf } from "@/utils/apiErrors";
import { formatDayMonth, todayInLima } from "@/utils/shoppingFormat";
import type {
    IMealPlan,
    IMealPlanEntry,
    IMealPlanEntryPayload,
    IMealPlanLeftoverSource,
    IMealPlanSettingsPayload,
    IRecipe,
    MealType
} from "@/interfaces/IShopping";
import { MEALS, MONTHS, WEEKDAYS, WEEK_GRID_COLUMNS, type MenuDay } from "./menuConstants";
import { addDays, mondayOf, parseIso } from "./menuDate";

/**
 * The saved week: state, loading, navigation and the entry/settings writes.
 * It deliberately does not know about suggestions, drag-and-drop, budget or
 * sharing; those live in their own composables.
 */
export function useMenuPlanState() {
    const router = useRouter();
    const route = useRoute();
    const toast = useToast();
    const isMobile = useIsMobile();

    const menu = ref<IMealPlan | null>(null);
    const recipes = ref<IRecipe[]>([]);
    const loading = ref(false);
    const error = ref<string | null>(null);
    const routeWeekStart = typeof route.query.week_start === "string" ? route.query.week_start : null;
    const weekStart = ref(routeWeekStart ?? mondayOf(parseIso(todayInLima())));
    const autoAdvanced = ref(false);
    const selectedDate = ref<string | null>(null);
    const viewMode = ref<"week" | "day">(isMobile.value ? "day" : "week");
    const suggestionVisible = ref(false);

    const entrySheet = ref<{ date: string; mealType: MealType; entry: IMealPlanEntry | null } | null>(null);
    const leftoverSources = ref<IMealPlanLeftoverSource[]>([]);
    const leftoverSourcesLoading = ref(false);
    const leftoverSourcesError = ref<string | null>(null);
    const settingsOpen = ref(false);
    const savingEntry = ref(false);
    const savingSettings = ref(false);
    const reprogramming = ref<number | null>(null);
    const entryErrors = ref<Record<string, string>>({});

    const activeMealTypes = computed(() =>
        MEALS.filter((meal) => menu.value?.settings.meal_types.includes(meal.value))
    );

    const allPlanDays = computed<MenuDay[]>(() => {
        if (!menu.value) return [];

        return Array.from({ length: 7 }, (_, index) => {
            const date = addDays(menu.value!.week.starts_on, index);
            const parsed = parseIso(date);
            const weekday = ((parsed.getDay() + 6) % 7) + 1;

            return {
                date,
                weekday,
                label: WEEKDAYS[index],
                shortDate: `${parsed.getDate()} ${MONTHS[parsed.getMonth()]}`
            };
        }).filter((day) => menu.value!.settings.plan_weekdays.includes(day.weekday));
    });

    const visibleDays = computed<MenuDay[]>(() => {
        if (!menu.value) return [];

        const days = allPlanDays.value;
        const today = todayInLima();
        const isCurrentWeek = menu.value.week.starts_on <= today && today <= menu.value.week.ends_on;

        return isCurrentWeek ? days.filter((day) => day.date >= today) : days;
    });

    const selectedDay = computed(
        () => visibleDays.value.find((day) => day.date === selectedDate.value) ?? visibleDays.value[0] ?? null
    );

    const weekIsPast = computed(() => menu.value !== null && menu.value.week.ends_on < todayInLima());

    const weekGridClass = computed(() => {
        const count = Math.min(7, Math.max(1, visibleDays.value.length));

        return count === 7 ? `${WEEK_GRID_COLUMNS[count]} min-w-[860px]` : WEEK_GRID_COLUMNS[count];
    });

    const weekRangeLabel = computed(() =>
        menu.value
            ? `Semana del ${formatDayMonth(menu.value.week.starts_on)} al ${formatDayMonth(menu.value.week.ends_on)}`
            : ""
    );

    const entryFor = (date: string, meal: MealType): IMealPlanEntry | null =>
        menu.value?.entries.find((entry) => entry.plan_date === date && entry.meal_type === meal) ?? null;

    const plannedMealsFor = (date: string): number =>
        menu.value?.entries.filter((entry) => entry.plan_date === date).length ?? 0;

    const adherence = computed(() => {
        const home = (menu.value?.entries ?? []).filter((entry) => entry.kind === "recipe" || entry.kind === "leftover");
        const count = (status: string) => home.filter((entry) => entry.status === status).length;
        const cooked = count("cooked");
        const leftovers = count("leftover");
        const fulfilled = cooked + leftovers;

        return {
            planned: home.length,
            fulfilled,
            percentage: home.length === 0 ? 0 : Math.round((fulfilled * 100) / home.length),
            cooked,
            leftovers,
            ateOut: count("ate_out"),
            skipped: count("skipped"),
            pending: count("planned")
        };
    });

    const pendingMeals = computed(() => menu.value?.pending ?? []);

    const entryTitle = (entry: IMealPlanEntry): string => {
        if (entry.kind === "eat_out") return "Comer fuera";
        if (entry.kind === "free") return "Comida libre";
        return entry.recipe?.name ?? entry.leftover_from?.recipe_name ?? "Receta";
    };

    const entryDrinkTitle = (entry: IMealPlanEntry): string | null => entry.drink_recipe?.name ?? null;

    const entryIsAi = (entry: IMealPlanEntry | null): boolean =>
        entry?.kind === "recipe" && entry.recipe?.origin === "ai";

    const entryMeta = (entry: IMealPlanEntry): string => {
        if (entry.kind === "eat_out" || entry.kind === "free") return entry.kind_label;
        if (entry.kind === "leftover") {
            return `${entry.servings} porc. · de ${entry.leftover_from ? formatDayMonth(entry.leftover_from.plan_date) : "otra comida"}`;
        }
        const status = entry.status !== "planned" ? ` · ${entry.status_label}` : "";
        if (entry.cook_servings > entry.servings) {
            return `${entry.servings} porc. · cocina ${entry.cook_servings} · deja sobras${status}`;
        }
        return `${entry.servings} porc.${status}`;
    };

    const loadLeftoverSources = async (date: string, mealType: MealType, entryId: number | null) => {
        leftoverSourcesLoading.value = true;
        leftoverSourcesError.value = null;
        leftoverSources.value = [];

        try {
            const { data } = await MealPlanRepository.leftoverSources(date, mealType, entryId ?? undefined);
            leftoverSources.value = data.data;
        } catch {
            leftoverSourcesError.value = "No pudimos cargar las sobras disponibles.";
        } finally {
            leftoverSourcesLoading.value = false;
        }
    };

    const openEntry = (date: string, mealType: MealType) => {
        entryErrors.value = {};
        const entry = entryFor(date, mealType);
        entrySheet.value = { date, mealType, entry };
        void loadLeftoverSources(date, mealType, entry?.id ?? null);
    };

    const load = async () => {
        loading.value = true;
        error.value = null;

        try {
            const [menuResponse, recipesResponse] = await Promise.all([
                MealPlanRepository.show(weekStart.value),
                RecipeRepository.index()
            ]);
            menu.value = menuResponse.data.data;
            recipes.value = recipesResponse.data.data;
            weekStart.value = menu.value.week.starts_on;
            void router.replace({ query: { ...route.query, week_start: weekStart.value } });

            const requestedDate = typeof route.query.date === "string" ? route.query.date : null;
            const requestedMeal = typeof route.query.meal === "string" ? route.query.meal : null;
            const requestedMealType = MEALS.find((meal) => meal.value === requestedMeal)?.value;

            if (requestedDate && requestedMealType && allPlanDays.value.some((day) => day.date === requestedDate)) {
                const query = Object.fromEntries(
                    Object.entries(route.query).filter(([key]) => key !== "date" && key !== "meal")
                );
                query.week_start = weekStart.value;
                void router.replace({ query });
                openEntry(requestedDate, requestedMealType);
            }

            const today = todayInLima();
            const isCurrentWeek = menu.value.week.starts_on <= today && today <= menu.value.week.ends_on;
            const weekday = ((parseIso(today).getDay() + 6) % 7) + 1;
            const isWeekend = weekday >= 6;

            if (!routeWeekStart && !autoAdvanced.value && isCurrentWeek && (isWeekend || visibleDays.value.length === 0)) {
                autoAdvanced.value = true;
                weekStart.value = addDays(menu.value.week.starts_on, 7);
                await load();
                return;
            }

            selectedDate.value = visibleDays.value.find((day) => day.date === today)?.date ?? visibleDays.value[0]?.date ?? null;
        } catch {
            error.value = "No pudimos cargar el menú.";
        } finally {
            loading.value = false;
        }
    };

    const selectWeek = async (event: Event) => {
        const value = (event.target as HTMLInputElement).value;

        if (value === "") {
            return;
        }

        autoAdvanced.value = true;
        suggestionVisible.value = false;
        weekStart.value = mondayOf(parseIso(value));
        await load();
    };

    const changeWeek = async (delta: number) => {
        autoAdvanced.value = true;
        suggestionVisible.value = false;
        weekStart.value = addDays(weekStart.value, delta * 7);
        await load();
    };

    const goToCurrentWeek = async () => {
        autoAdvanced.value = true;
        suggestionVisible.value = false;
        weekStart.value = mondayOf(parseIso(todayInLima()));
        await load();
    };

    const saveEntry = async (payload: IMealPlanEntryPayload) => {
        if (savingEntry.value) return;

        savingEntry.value = true;
        entryErrors.value = {};

        try {
            await MealPlanRepository.saveEntry(payload);
            toast.success("Menú actualizado");
            entrySheet.value = null;
            await load();
        } catch (e) {
            const fields = validationErrorsOf(e);
            entryErrors.value = fields;
            if (Object.keys(fields).length === 0) {
                toast.error("No pudimos guardar la comida");
            }
        } finally {
            savingEntry.value = false;
        }
    };

    const removeEntry = async () => {
        const entry = entrySheet.value?.entry;
        if (!entry || savingEntry.value) return;

        savingEntry.value = true;

        try {
            await MealPlanRepository.removeEntry(entry.id);
            toast.success("Comida quitada del menú");
            entrySheet.value = null;
            await load();
        } catch {
            toast.error("No pudimos quitar la comida");
        } finally {
            savingEntry.value = false;
        }
    };

    const saveSettings = async (payload: IMealPlanSettingsPayload) => {
        if (savingSettings.value) return;

        savingSettings.value = true;

        try {
            await MealPlanRepository.updateSettings(payload);
            toast.success("Configuración del menú guardada");
            settingsOpen.value = false;
            await load();
        } catch {
            toast.error("No pudimos guardar la configuración");
        } finally {
            savingSettings.value = false;
        }
    };

    const reprogram = async (entry: IMealPlanEntry) => {
        if (reprogramming.value !== null) return;

        reprogramming.value = entry.id;

        try {
            const { data } = await MealPlanRepository.reprogramEntry(entry.id);
            await load();
            toast.success(`${entryTitle(entry)} quedó programada para el ${formatDayMonth(data.data.plan_date)}.`);
        } catch {
            toast.error("No pudimos reprogramar la comida");
        } finally {
            reprogramming.value = null;
        }
    };

    return {
        router,
        route,
        toast,
        menu,
        recipes,
        loading,
        error,
        weekStart,
        selectedDate,
        viewMode,
        suggestionVisible,
        entrySheet,
        leftoverSources,
        leftoverSourcesLoading,
        leftoverSourcesError,
        settingsOpen,
        savingEntry,
        savingSettings,
        reprogramming,
        entryErrors,
        activeMealTypes,
        allPlanDays,
        visibleDays,
        selectedDay,
        weekIsPast,
        weekGridClass,
        weekRangeLabel,
        entryFor,
        plannedMealsFor,
        adherence,
        pendingMeals,
        entryTitle,
        entryDrinkTitle,
        entryIsAi,
        entryMeta,
        load,
        selectWeek,
        changeWeek,
        goToCurrentWeek,
        openEntry,
        saveEntry,
        removeEntry,
        saveSettings,
        reprogram
    };
}
