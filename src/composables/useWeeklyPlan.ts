import { computed, onMounted, ref, type Ref } from "vue";
import ShoppingRepository from "@/repositories/ShoppingRepository";
import type { IWeeklyPlan } from "@/interfaces/IShopping";

const LOAD_ERROR = 'No pudimos cargar tu plan de compras.';

/**
 * The weekly plan, with its three-part async state.
 *
 * A reload keeps the previous plan on screen (the view only shows a skeleton
 * while there is nothing to show), but a failed load drops it: after a failure
 * the user cannot tell whether the lines on screen are still the plan.
 */
export function useWeeklyPlan() {
    const plan: Ref<IWeeklyPlan | null> = ref(null);
    const loading = ref(true);
    const error = ref<string | null>(null);

    // Only the newest request may write: a slow answer to an older one would
    // otherwise overwrite the plan the user is already looking at.
    let latest = 0;

    const load = async () => {
        const request = ++latest;
        loading.value = true;
        error.value = null;

        try {
            const { data } = await ShoppingRepository.weeklyPlan();
            if (request !== latest) return;
            plan.value = (data as { data: IWeeklyPlan }).data;
        } catch {
            if (request !== latest) return;
            plan.value = null;
            error.value = LOAD_ERROR;
        } finally {
            if (request === latest) {
                loading.value = false;
            }
        }
    };

    /**
     * No lines and nothing covered means no habit exists. Habits that the pantry
     * fully covers leave `lines` empty too, and that is a different screen.
     */
    const isEmpty = computed(
        () => plan.value !== null && plan.value.lines.length === 0 && plan.value.covered.length === 0
    );

    onMounted(load);

    return { plan, loading, error, isEmpty, load };
}
