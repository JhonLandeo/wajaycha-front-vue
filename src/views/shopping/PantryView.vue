<template>
    <section>
        <ShoppingLibraryNav />

        <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
                <h2 class="text-lg font-bold text-ink">Despensa</h2>
                <p class="text-xs text-ink-muted">Ordenada por estantes, como en casa.</p>
            </div>
            <Button type="button" class="min-h-11" @click="openAdd">Agregar</Button>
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

        <template v-else>
            <div class="mb-3 flex flex-wrap items-end gap-2">
                <Field label="Buscar en tu despensa" input-id="pantry-search" class="min-w-0 flex-1">
                    <template #default="{ id }">
                        <input :id="id" v-model="query" type="search" class="form-input"
                            placeholder="Nombre del producto" />
                    </template>
                </Field>
                <Field label="Vencimiento" input-id="pantry-expiry-filter" class="w-full sm:w-48">
                    <template #default="{ id }">
                        <BaseSelect :input-id="id" v-model="expiryFilter" :options="EXPIRY_OPTIONS"
                            aria-label="Filtrar por vencimiento" />
                    </template>
                </Field>
            </div>

            <div v-if="filteredItems.length > 0" class="space-y-6">
                <section v-for="shelf in shelves" :key="shelf.shelf" class="space-y-2"
                    :aria-labelledby="shelfId(shelf.shelf)">
                    <div class="flex items-end justify-between gap-3 border-b border-line pb-2">
                        <h3 :id="shelfId(shelf.shelf)"
                            class="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-ink-soft">
                            <span
                                class="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-surface-hover text-ink-muted">
                                <v-icon :name="SHELF_ICONS[shelf.shelf]" scale="0.85" aria-hidden="true" />
                            </span>
                            {{ shelf.shelf }}
                        </h3>
                        <span class="text-2xs font-bold tabular-nums text-ink-faint">
                            {{ shelf.items.length }}
                        </span>
                    </div>

                    <ul class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                        <PantryItemRow v-for="item in shelf.items" :key="item.id" :item="item" :today="today"
                            @edit="openEdit(item)" @remove="deleting = item" />
                    </ul>

                    <div class="h-2 rounded-full bg-gradient-to-b from-line to-line-soft shadow-inner" aria-hidden="true">
                    </div>
                </section>
            </div>

            <div v-else class="card p-6 text-center">
                <p class="text-base font-bold text-ink">No encontramos productos</p>
                <p class="mt-1 text-sm text-ink-muted">Prueba con otro nombre.</p>
                <Button variant="outline" class="mt-4" @click="clearFilters">Limpiar filtros</Button>
            </div>
        </template>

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
import { computed, ref } from "vue";
import { usePantry } from "@/composables/usePantry";
import { useProductCatalogue } from "@/composables/useProductCatalogue";
import type { IPantryItem, IPantryItemPayload } from "@/interfaces/IShopping";
import { groupPantryItems, type PantryShelf } from "@/utils/pantryShelves";
import { normalizeForSearch } from "@/utils/search";
import { isExpired, isExpiringSoon, matchesSearch, todayInLima } from "@/utils/shoppingFormat";
import BaseSelect from "@/components/BaseSelect.vue";
import ConfirmDeleteSheet from "@/views/shopping/components/ConfirmDeleteSheet.vue";
import Field from "@/components/Field.vue";
import PantryItemForm from "@/views/shopping/components/PantryItemForm.vue";
import PantryItemRow from "@/views/shopping/components/PantryItemRow.vue";
import ShoppingLibraryNav from "@/views/shopping/components/ShoppingLibraryNav.vue";
import Button from "@/components/Button.vue";

const { items, loading, error, saving, formErrors, load, save, remove, clearFormErrors } = usePantry();
const catalogue = useProductCatalogue();

const today = todayInLima();
const query = ref("");
const expiryFilter = ref<"all" | "soon" | "expired">("all");

const EXPIRY_OPTIONS: { value: "all" | "soon" | "expired"; label: string }[] = [
    { value: "all", label: "Todas" },
    { value: "soon", label: "Vencen pronto" },
    { value: "expired", label: "Vencidos" }
];

const expiryRank = (item: IPantryItem): number => {
    if (!item.expires_on) return 2;
    if (isExpired(item.expires_on, today)) return 0;
    if (isExpiringSoon(item.expires_on, today)) return 1;
    return 2;
};

const filteredItems = computed(() =>
    items.value
        .filter((item) => matchesSearch(item.product?.name ?? "", query.value))
        .filter((item) => {
            if (expiryFilter.value === "all") return true;
            if (!item.expires_on) return false;
            if (expiryFilter.value === "expired") return isExpired(item.expires_on, today);
            return isExpiringSoon(item.expires_on, today);
        })
        .sort((a, b) =>
            expiryRank(a) - expiryRank(b)
            || (a.product?.name ?? "").localeCompare(b.product?.name ?? "")
        )
);

const SHELF_ICONS: Record<PantryShelf, string> = {
    Frutas: "fa-apple-alt",
    Verduras: "fa-carrot",
    "Carnes y pescados": "fa-drumstick-bite",
    "Lácteos y huevos": "fa-egg",
    "Granos y menestras": "fa-seedling",
    Panadería: "fa-bread-slice",
    Despensa: "fa-box",
    Bebidas: "fa-coffee",
    Limpieza: "fa-broom",
    Otros: "fa-question-circle"
};

const shelfId = (shelf: PantryShelf): string =>
    `pantry-shelf-${normalizeForSearch(shelf).replace(/[^a-z0-9]+/g, "-")}`;

const shelves = computed(() =>
    groupPantryItems(filteredItems.value, (item) => item.product?.name ?? "")
);

const clearFilters = () => {
    query.value = "";
    expiryFilter.value = "all";
};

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
