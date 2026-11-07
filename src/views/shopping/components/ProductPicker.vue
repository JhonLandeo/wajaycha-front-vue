<!--
    Buscar un producto del catalogo o crear uno propio.

    Vive DENTRO del formulario (que ya es un modal) y no como una hoja encima:
    dos overlays apilados comparten el `popstate` del boton «atras», y cerrar el
    de arriba cierra tambien el de abajo. Aqui el formulario cambia de paso en
    vez de abrir otro overlay.

    Sin `<form>` propio: el cuerpo del modal ya esta dentro de uno, y los
    formularios anidados no existen en HTML. Enter en un campo crea el producto
    por su cuenta (`@keydown.enter.prevent`) para que no dispare el «Guardar»
    del modal.
-->
<template>
    <div class="space-y-4">
        <template v-if="mode === 'search'">
            <div>
                <label :for="searchId" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">
                    Buscar producto
                </label>
                <input :id="searchId" v-model="query" type="search" autocomplete="off" placeholder="Arroz, pollo, leche…"
                    class="form-input min-h-[44px] w-full rounded-xl text-sm" @keydown.enter.prevent />
            </div>

            <p v-if="loading" role="status" class="text-sm text-gray-500 dark:text-neutral-400">Cargando productos…</p>

            <div v-else-if="error">
                <p role="alert" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
                <button type="button" class="btn-outline mt-3 min-h-[44px]" @click="emit('retry')">Reintentar</button>
            </div>

            <template v-else>
                <ul v-if="products.length > 0" class="max-h-[50dvh] divide-y divide-gray-100 overflow-y-auto dark:divide-neutral-700">
                    <li v-for="item in products" :key="item.id">
                        <button type="button"
                            class="flex min-h-[48px] w-full items-center justify-between gap-3 px-1 text-left text-sm hover:bg-gray-50 dark:hover:bg-neutral-700/50"
                            @click="emit('pick', item)">
                            <span class="min-w-0 break-words font-semibold text-gray-900 dark:text-neutral-100">{{ item.name }}</span>
                            <span class="shrink-0 text-gray-500 dark:text-neutral-400">{{ item.unit }}</span>
                        </button>
                    </li>
                </ul>
                <p v-else class="text-sm text-gray-500 dark:text-neutral-400">
                    No encontramos «{{ query }}» en el catálogo.
                </p>

                <button type="button" class="btn-outline min-h-[44px] w-full" @click="startCreate">Crear mío</button>
            </template>

            <button type="button" class="min-h-[44px] text-sm font-bold text-primaryDeep hover:underline dark:text-primary"
                @click="emit('cancel')">
                Volver
            </button>
        </template>

        <template v-else>
            <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Crear un producto propio</p>

            <div>
                <label :for="nameId" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">Nombre</label>
                <input :id="nameId" v-model="draftName" type="text" maxlength="255"
                    class="form-input min-h-[44px] w-full rounded-xl text-sm" :class="{ 'border-red-500': createErrors.name }"
                    :aria-invalid="createErrors.name ? 'true' : undefined" @keydown.enter.prevent="submit" />
                <p v-if="createErrors.name" class="mt-1 text-xs text-red-500">{{ createErrors.name }}</p>
            </div>

            <div>
                <label :for="unitId" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">Unidad</label>
                <BaseSelect v-model="draftUnit" :options="unitOptions" :input-id="unitId" class="w-full"
                    :invalid="Boolean(createErrors.unit)" aria-label="Unidad" />
                <p v-if="createErrors.unit" class="mt-1 text-xs text-red-500">{{ createErrors.unit }}</p>
            </div>

            <p v-if="createErrors._" role="alert" class="text-sm text-red-600 dark:text-red-400">{{ createErrors._ }}</p>

            <div class="flex flex-col gap-2 sm:flex-row">
                <button type="button" class="btn-primary min-h-[44px] flex-1 disabled:opacity-50" :disabled="creating" @click="submit">
                    {{ creating ? 'Creando…' : 'Crear' }}
                </button>
                <button type="button" class="btn-outline min-h-[44px] flex-1" @click="mode = 'search'">
                    Volver a la búsqueda
                </button>
            </div>
        </template>
    </div>
</template>

<script lang="ts" setup>
import { ref, useId } from "vue";
import type { IProduct, IProductPayload, ShoppingUnit } from "@/interfaces/IShopping";
import BaseSelect from "@/components/BaseSelect.vue";
import { SHOPPING_UNITS } from "@/utils/shoppingFormat";

const props = defineProps<{
    /** Already narrowed by the owner to what matches `query`. */
    products: IProduct[];
    loading: boolean;
    error: string | null;
    creating: boolean;
    createErrors: Record<string, string>;
    /** Resolves to the created product, or `null` when it could not be created. */
    createProduct: (payload: IProductPayload) => Promise<IProduct | null>;
}>();

const emit = defineEmits<{
    (e: 'pick', product: IProduct): void;
    (e: 'cancel'): void;
    (e: 'retry'): void;
}>();

const query = defineModel<string>('query', { default: '' });

const searchId = useId();
const nameId = useId();
const unitId = useId();

const mode = ref<'search' | 'create'>('search');
const draftName = ref('');
const unitOptions = SHOPPING_UNITS.map((unit) => ({ value: unit, label: unit }));
const draftUnit = ref<ShoppingUnit>('kg');

const startCreate = () => {
    draftName.value = query.value;
    mode.value = 'create';
};

const submit = async () => {
    const created = await props.createProduct({ name: draftName.value, unit: draftUnit.value });

    if (created) {
        emit('pick', created);
    }
};
</script>
