<template>
    <section>
        <div class="mb-3 flex items-center justify-between gap-3">
            <h2 class="text-lg font-bold text-gray-900 dark:text-neutral-100">Hábitos</h2>
            <button type="button" class="btn-primary min-h-[44px]" @click="openAdd">Declarar</button>
        </div>

        <div v-if="loading && habits.length === 0" role="status" aria-label="Cargando los hábitos" class="space-y-3 animate-pulse">
            <div class="h-14 rounded-xl bg-gray-100 dark:bg-neutral-800"></div>
            <div class="h-14 rounded-xl bg-gray-100 dark:bg-neutral-800"></div>
            <div class="h-14 rounded-xl bg-gray-100 dark:bg-neutral-800"></div>
        </div>

        <div v-else-if="error" role="alert" class="card p-4">
            <p class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
            <button type="button" class="btn-outline mt-3 min-h-[44px]" @click="load">Reintentar</button>
        </div>

        <div v-else-if="habits.length === 0" class="card p-6 text-center">
            <p class="text-base font-bold text-gray-900 dark:text-neutral-100">Aún no declaraste hábitos</p>
            <p class="mt-1 text-sm text-gray-500 dark:text-neutral-400">
                Dinos cuánto consumes por semana y armamos la lista de lo que te falta.
            </p>
            <button type="button" class="btn-primary mt-4 min-h-[44px]" @click="openAdd">
                Declarar mi primer hábito
            </button>
        </div>

        <ul v-else class="divide-y divide-gray-100 dark:divide-neutral-700">
            <HabitRow v-for="habit in habits" :key="habit.id" :habit="habit" @edit="openEdit(habit)"
                @remove="deleting = habit" />
        </ul>

        <HabitForm v-if="formOpen" v-model:query="catalogue.query.value" :habit="editing"
            :products="catalogue.filtered.value" :catalogue-loading="catalogue.loading.value"
            :catalogue-error="catalogue.error.value" :creating="catalogue.creating.value"
            :create-errors="catalogue.createErrors.value" :create-product="catalogue.create"
            :saving="saving" :server-errors="formErrors" @close="formOpen = false" @retry="catalogue.load"
            @save="onSave" />

        <ConfirmDeleteSheet v-if="deleting"
            :title="`¿Eliminar el hábito de ${deleting.product?.name ?? 'este producto'}?`"
            description="Deja de contar en tu lista de compras." :busy="saving" @close="deleting = null"
            @confirm="onConfirmDelete" />
    </section>
</template>

<script lang="ts" setup>
import { ref } from "vue";
import { useHabits } from "@/composables/useHabits";
import { useProductCatalogue } from "@/composables/useProductCatalogue";
import type { IConsumptionHabit, IConsumptionHabitPayload } from "@/interfaces/IShopping";
import ConfirmDeleteSheet from "@/views/shopping/components/ConfirmDeleteSheet.vue";
import HabitForm from "@/views/shopping/components/HabitForm.vue";
import HabitRow from "@/views/shopping/components/HabitRow.vue";

const { habits, loading, error, saving, formErrors, load, save, remove, clearFormErrors } = useHabits();
const catalogue = useProductCatalogue();

const formOpen = ref(false);
const editing = ref<IConsumptionHabit | null>(null);
const deleting = ref<IConsumptionHabit | null>(null);

const openAdd = () => {
    editing.value = null;
    clearFormErrors();
    formOpen.value = true;
};

const openEdit = (habit: IConsumptionHabit) => {
    editing.value = habit;
    clearFormErrors();
    formOpen.value = true;
};

/** The form closes only when the save worked: on a 422 the user keeps what they typed. */
const onSave = async (payload: IConsumptionHabitPayload) => {
    if (await save(payload, editing.value?.id)) {
        formOpen.value = false;
    }
};

const onConfirmDelete = async () => {
    if (deleting.value && (await remove(deleting.value.id))) {
        deleting.value = null;
    }
};
</script>
