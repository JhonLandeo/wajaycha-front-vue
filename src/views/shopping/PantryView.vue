<template>
    <section>
        <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-lg font-bold text-gray-900 dark:text-neutral-100">Despensa</h2>
            <div class="flex items-center gap-2">
                <router-link :to="{ name: 'shopping-habits' }" class="btn-outline min-h-[44px] px-3 text-sm">
                    Hábitos
                </router-link>
                <button type="button" class="btn-primary min-h-[44px]" @click="openAdd">Agregar</button>
            </div>
        </div>

        <div v-if="loading && items.length === 0" role="status" aria-label="Cargando la despensa" class="space-y-3 animate-pulse">
            <div class="h-14 rounded-xl bg-gray-100 dark:bg-neutral-800"></div>
            <div class="h-14 rounded-xl bg-gray-100 dark:bg-neutral-800"></div>
            <div class="h-14 rounded-xl bg-gray-100 dark:bg-neutral-800"></div>
        </div>

        <div v-else-if="error" role="alert" class="card p-4">
            <p class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
            <button type="button" class="btn-outline mt-3 min-h-[44px]" @click="load">Reintentar</button>
        </div>

        <div v-else-if="items.length === 0" class="card p-6 text-center">
            <p class="text-base font-bold text-gray-900 dark:text-neutral-100">Tu despensa está vacía</p>
            <p class="mt-1 text-sm text-gray-500 dark:text-neutral-400">
                Lo que anotes aquí se descuenta de lo que te falta comprar.
            </p>
            <button type="button" class="btn-primary mt-4 min-h-[44px]" @click="openAdd">
                Agregar mi primer producto
            </button>
        </div>

        <ul v-else class="divide-y divide-gray-100 dark:divide-neutral-700">
            <PantryItemRow v-for="item in items" :key="item.id" :item="item" :today="today"
                @edit="openEdit(item)" @remove="deleting = item" />
        </ul>

        <PantryItemForm v-if="formOpen" v-model:query="catalogue.query.value" :item="editing"
            :products="catalogue.filtered.value" :catalogue-loading="catalogue.loading.value"
            :catalogue-error="catalogue.error.value" :creating="catalogue.creating.value"
            :create-errors="catalogue.createErrors.value" :create-product="catalogue.create"
            :saving="saving" :server-errors="formErrors" @close="formOpen = false" @retry="catalogue.load"
            @save="onSave" />

        <ConfirmDeleteSheet v-if="deleting" :title="`¿Eliminar ${deleting.product?.name ?? 'este item'} de tu despensa?`"
            description="No se puede deshacer." :busy="saving" @close="deleting = null" @confirm="onConfirmDelete" />
    </section>
</template>

<script lang="ts" setup>
import { ref } from "vue";
import { usePantry } from "@/composables/usePantry";
import { useProductCatalogue } from "@/composables/useProductCatalogue";
import type { IPantryItem, IPantryItemPayload } from "@/interfaces/IShopping";
import { todayInLima } from "@/utils/shoppingFormat";
import ConfirmDeleteSheet from "@/views/shopping/components/ConfirmDeleteSheet.vue";
import PantryItemForm from "@/views/shopping/components/PantryItemForm.vue";
import PantryItemRow from "@/views/shopping/components/PantryItemRow.vue";

const { items, loading, error, saving, formErrors, load, save, remove, clearFormErrors } = usePantry();
const catalogue = useProductCatalogue();

const today = todayInLima();

const formOpen = ref(false);
const editing = ref<IPantryItem | null>(null);
const deleting = ref<IPantryItem | null>(null);

const openAdd = () => {
    editing.value = null;
    clearFormErrors();
    formOpen.value = true;
};

const openEdit = (item: IPantryItem) => {
    editing.value = item;
    clearFormErrors();
    formOpen.value = true;
};

/** The form closes only when the save worked: on a 422 the user keeps what they typed. */
const onSave = async (payload: IPantryItemPayload) => {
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
