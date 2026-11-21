<template>
    <section>
        <ShoppingLibraryNav />

        <div class="mb-3 flex items-center justify-between gap-3">
            <h2 class="text-lg font-bold text-ink">Hábitos</h2>
            <Button type="button" class="min-h-11" @click="openAdd">Declarar</Button>
        </div>

        <p class="mb-3 text-sm text-ink-muted">
            Lo que declares aquí alimenta tu
            <router-link :to="{ name: 'shopping-compra', query: { sources: 'habits' } }"
                class="inline-flex min-h-11 items-center font-bold text-action-strong hover:underline">
                Compra
            </router-link>.
        </p>

        <div v-if="loading && habits.length === 0" role="status" aria-label="Cargando los hábitos" class="space-y-3 animate-pulse">
            <div class="h-14 rounded-xl bg-surface-hover"></div>
            <div class="h-14 rounded-xl bg-surface-hover"></div>
            <div class="h-14 rounded-xl bg-surface-hover"></div>
        </div>

        <div v-else-if="error" role="alert" class="card p-4">
            <p class="text-sm text-danger">{{ error }}</p>
            <Button variant="outline" type="button" class="mt-3 min-h-11" @click="load">Reintentar</Button>
        </div>

        <div v-else-if="habits.length === 0" class="card p-6 text-center">
            <p class="text-base font-bold text-ink">Aún no declaraste hábitos</p>
            <p class="mt-1 text-sm text-ink-muted">
                Dinos cuánto consumes por semana y armamos la lista de lo que te falta.
            </p>
            <Button type="button" class="mt-4 min-h-11" @click="openAdd">
                Declarar mi primer hábito
            </Button>
        </div>

        <ul v-else class="divide-y divide-line-soft">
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
import ShoppingLibraryNav from "@/views/shopping/components/ShoppingLibraryNav.vue";
import Button from "@/components/Button.vue";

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
