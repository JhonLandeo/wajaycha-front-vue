import { computed, ref } from "vue";
import type { Ref } from "vue";
import { useToast } from "vue-toastification";
import MealPlanRepository from "@/repositories/MealPlanRepository";

interface ClearContext {
    weekStart: Ref<string>;
    load: () => Promise<void>;
}

/** Vaciar un día o la semana, con su diálogo de confirmación. */
export function useMenuClear(context: ClearContext) {
    const toast = useToast();
    const confirmClearOpen = ref(false);
    const clearing = ref(false);
    const pendingClear = ref<{ kind: "week" | "day"; date?: string } | null>(null);

    const clearTitle = computed(() =>
        pendingClear.value?.kind === "day" ? "¿Vaciar el día?" : "¿Vaciar la semana?"
    );

    const clearMessage = computed(() =>
        pendingClear.value?.kind === "day"
            ? "Se quitan las comidas planificadas de ese día."
            : "Se quitan todas las comidas planificadas."
    );

    const requestClearWeek = () => {
        pendingClear.value = { kind: "week" };
        confirmClearOpen.value = true;
    };

    const requestClearDay = (date: string) => {
        pendingClear.value = { kind: "day", date };
        confirmClearOpen.value = true;
    };

    const confirmClear = async () => {
        const pending = pendingClear.value;
        if (!pending) return;

        clearing.value = true;
        try {
            if (pending.kind === "week") {
                await MealPlanRepository.clearWeek(context.weekStart.value);
                toast.success("Semana vaciada");
            } else if (pending.date) {
                await MealPlanRepository.clearDay(pending.date);
                toast.success("Día vaciado");
            }
            await context.load();
        } catch {
            toast.error(pending.kind === "week" ? "No pudimos vaciar la semana" : "No pudimos vaciar el día");
        } finally {
            clearing.value = false;
            confirmClearOpen.value = false;
            pendingClear.value = null;
        }
    };

    return {
        confirmClearOpen,
        clearing,
        clearTitle,
        clearMessage,
        requestClearWeek,
        requestClearDay,
        confirmClear
    };
}
