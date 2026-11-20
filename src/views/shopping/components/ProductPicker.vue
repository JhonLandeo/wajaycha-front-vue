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
            <Field label="Buscar producto" :input-id="searchId">
                <template #default="{ id }">
                    <input :id="id" v-model="query" type="search" autocomplete="off" placeholder="Arroz, pollo, leche…"
                        class="form-input min-h-11 w-full rounded-xl text-sm" @keydown.enter.prevent />
                </template>
            </Field>

            <p v-if="loading" role="status" class="text-sm text-ink-muted">Cargando productos…</p>

            <div v-else-if="error">
                <p role="alert" class="text-sm text-danger">{{ error }}</p>
                <Button variant="outline" type="button" class="mt-3 min-h-11" @click="emit('retry')">Reintentar</Button>
            </div>

            <template v-else>
                <ul v-if="products.length > 0" class="max-h-[50dvh] divide-y divide-line-soft overflow-y-auto divide-line-soft">
                    <li v-for="item in products" :key="item.id">
                        <button type="button"
                            class="flex min-h-12 w-full items-center justify-between gap-3 px-1 text-left text-sm hover:bg-surface-hover"
                            @click="emit('pick', item)">
                            <span class="min-w-0 break-words font-semibold text-ink">{{ item.name }}</span>
                            <span class="shrink-0 text-ink-muted">{{ item.unit }}</span>
                        </button>
                    </li>
                </ul>
                <p v-else class="text-sm text-ink-muted">
                    No encontramos «{{ query }}» en el catálogo.
                </p>

                <Button variant="outline" type="button" class="min-h-11 w-full" @click="startCreate">Crear mío</Button>
            </template>

            <button type="button" class="min-h-11 text-sm font-bold text-action-strong hover:underline "
                @click="emit('cancel')">
                Volver
            </button>
        </template>

        <template v-else>
            <p class="text-sm font-bold text-ink">Crear un producto propio</p>

            <div>
                <label :for="nameId" class="mb-1.5 block text-sm font-semibold text-ink-soft">Nombre</label>
                <input :id="nameId" v-model="draftName" type="text" maxlength="255"
                    class="form-input min-h-11 w-full rounded-xl text-sm" :class="{ 'border-danger': createErrors.name }"
                    :aria-invalid="createErrors.name ? 'true' : undefined" @keydown.enter.prevent="submit" />
                <p v-if="createErrors.name" class="mt-1 text-xs text-danger">{{ createErrors.name }}</p>
            </div>

            <div>
                <label :for="unitId" class="mb-1.5 block text-sm font-semibold text-ink-soft">Unidad</label>
                <BaseSelect v-model="draftUnit" :options="unitOptions" :input-id="unitId" class="w-full"
                    :invalid="Boolean(createErrors.unit)" aria-label="Unidad" />
                <p v-if="createErrors.unit" class="mt-1 text-xs text-danger">{{ createErrors.unit }}</p>
            </div>

            <p v-if="createErrors._" role="alert" class="text-sm text-danger">{{ createErrors._ }}</p>

            <div class="flex flex-col gap-2 sm:flex-row">
                <Button type="button" class="min-h-11 flex-1 disabled:opacity-50" :disabled="creating" @click="submit">
                    {{ creating ? 'Creando…' : 'Crear' }}
                </Button>
                <Button variant="outline" type="button" class="min-h-11 flex-1" @click="mode = 'search'">
                    Volver a la búsqueda
                </Button>
            </div>
        </template>
    </div>
</template>

<script lang="ts" setup>
import { ref, useId } from "vue";
import type { IProduct, IProductPayload, ShoppingUnit } from "@/interfaces/IShopping";
import BaseSelect from "@/components/BaseSelect.vue";
import Field from "@/components/Field.vue";
import { SHOPPING_UNITS } from "@/utils/shoppingFormat";
import Button from "@/components/Button.vue";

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
