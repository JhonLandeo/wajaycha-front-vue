<template>
    <section>
        <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-lg font-bold text-ink">Despensa</h2>
            <div class="flex items-center gap-2">
                <router-link :to="{ name: 'shopping-habits' }" class="inline-flex min-h-11 items-center justify-center rounded-2xl border border-line px-3 text-sm font-bold text-ink-soft hover:bg-surface-hover">
                    Hábitos
                </router-link>
                <Button type="button" class="min-h-11" @click="openAdd">Agregar</Button>
            </div>
        </div>

        <div v-if="loading && items.length === 0" role="status" aria-label="Cargando la despensa" class="space-y-3 animate-pulse">
            <div class="h-14 rounded-xl bg-surface-hover"></div>
            <div class="h-14 rounded-xl bg-surface-hover"></div>
            <div class="h-14 rounded-xl bg-surface-hover"></div>
        </div>

        <div v-else-if="error" role="alert" class="card p-4">
            <p class="text-sm text-danger">{{ error }}</p>
            <Button variant="outline" type="button" class="mt-3 min-h-11" @click="load">Reintentar</Button>
        </div>

        <div v-else-if="items.length === 0" class="card p-6 text-center">
            <p class="text-base font-bold text-ink">Tu despensa está vacía</p>
            <p class="mt-1 text-sm text-ink-muted">
                Lo que anotes aquí se descuenta de lo que te falta comprar.
            </p>
            <Button type="button" class="mt-4 min-h-11" @click="openAdd">
                Agregar mi primer producto
            </Button>
        </div>

        <ul v-else class="divide-y divide-line-soft">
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
import Button from "@/components/Button.vue";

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
