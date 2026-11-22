<template>
    <ModalDialog :title="title" size="md" :loading="saving" @close="emit('close')" @ok="save">
        <template #body>
            <div v-if="loading" role="status" class="py-8 text-center text-sm text-ink-muted">
                Cargando movimiento…
            </div>

            <div v-else-if="loadError" role="alert" class="space-y-3 py-6 text-center">
                <p class="text-sm text-danger">{{ loadError }}</p>
                <Button variant="outline" type="button" @click="load">Reintentar</Button>
            </div>

            <div v-else class="space-y-4">
                <div class="rounded-xl border border-line bg-surface-hover p-4">
                    <p class="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                        Total del movimiento
                    </p>
                    <p class="mt-1 text-xl font-bold text-ink">{{ formatCurrency(totalCents / 100) }}</p>
                    <p class="mt-1 text-xs font-semibold" :class="balanceClass">{{ balanceLabel }}</p>
                </div>

                <div class="space-y-3">
                    <div v-for="(row, index) in rows" :key="row.key"
                        class="rounded-xl border border-line p-3">
                        <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
                            <Field label="Categoría" :error="rowCategoryError(index)">
                                <template #default="{ id, invalid }">
                                    <BaseSelect v-model="row.category_id" :input-id="id" :invalid="invalid"
                                        :options="categoryOptions" :filter-by="filterOptionByName"
                                        class="w-full" aria-label="Categoría" />
                                </template>
                            </Field>

                            <Field label="Monto" :error="rowAmountError(index)">
                                <template #default="{ id, describedBy, invalid }">
                                    <input :id="id" :aria-describedby="describedBy"
                                        :aria-invalid="invalid || undefined" v-model="row.amount"
                                        type="number" inputmode="decimal" min="0.01" step="0.01"
                                        placeholder="0.00" class="form-input min-h-11 w-full rounded-xl text-sm" />
                                </template>
                            </Field>
                        </div>

                        <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
                            <div class="flex flex-wrap items-center gap-2">
                                <Button v-if="remainderFor(index) > 0" variant="ghost" size="sm" type="button"
                                    @click="useRemainder(index)">
                                    Usar resto ({{ formatCurrency(remainderFor(index) / 100) }})
                                </Button>
                                <span v-if="amountCents(row) > 0" class="text-xs text-ink-muted">
                                    {{ percentageFor(row) }}% del movimiento
                                </span>
                            </div>

                            <Button v-if="rows.length > 2" variant="ghost" size="sm" type="button"
                                :aria-label="`Quitar categoría ${index + 1}`" @click="removeRow(index)">
                                Quitar
                            </Button>
                        </div>
                    </div>
                </div>

                <Button variant="outline" type="button" class="w-full" @click="addRow">
                    Agregar categoría
                </Button>

                <div v-if="confirmClearOpen" class="rounded-xl border border-danger/30 bg-danger/5 p-3">
                    <p class="text-sm font-bold text-ink">¿Quitar el reparto?</p>
                    <p class="mt-1 text-xs text-ink-muted">
                        El movimiento dejará de estar repartido. Puedes dejarlo en una categoría o sin ninguna.
                    </p>

                    <Field label="Dejar en la categoría" class="mt-3">
                        <template #default="{ id }">
                            <BaseSelect v-model="clearCategoryId" :input-id="id" :options="categoryOptions"
                                :filter-by="filterOptionByName" clearable placeholder="Sin categoría" class="w-full"
                                aria-label="Dejar en la categoría" />
                        </template>
                    </Field>

                    <div class="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <Button variant="outline" type="button" :disabled="clearing"
                            @click="confirmClearOpen = false">
                            Cancelar
                        </Button>
                        <Button variant="danger" type="button" :loading="clearing" @click="clearSplit">
                            Sí, quitar
                        </Button>
                    </div>
                </div>

                <p v-if="generalError" role="alert"
                    class="rounded-xl bg-danger/10 p-3 text-xs font-semibold text-danger">
                    {{ generalError }}
                </p>
            </div>
        </template>

        <template #footer>
            <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Button v-if="hasExistingSplits" variant="danger-outline" type="button"
                    @click="openClear">
                    Quitar reparto
                </Button>
                <span v-else aria-hidden="true"></span>

                <Button type="button" :disabled="!isValid" :loading="saving" @click="save">
                    Guardar reparto
                </Button>
            </div>
        </template>
    </ModalDialog>
</template>

<script lang="ts" setup>
import axios from "axios";
import { computed, onMounted, ref } from "vue";
import ModalDialog from "@/components/ModalDialog.vue";
import BaseSelect from "@/components/BaseSelect.vue";
import type { SelectOption } from "@/components/BaseSelect.vue";
import Button from "@/components/Button.vue";
import Field from "@/components/Field.vue";
import type { ICategory } from "@/interfaces/ICategory";
import type { ITransaction } from "@/interfaces/ITransaction";
import TransactionRepository from "@/repositories/TransactionRepository";
import { filterOptionByName } from "@/utils/search";
import { formatCurrency } from "@/utils/formatters";
import { useToast } from "vue-toastification";

interface SplitRow {
    key: number;
    category_id: number | null;
    amount: string | number;
}

const props = defineProps<{
    transactionId: number;
    categories: ICategory[];
}>();

const emit = defineEmits<{
    close: [];
    saved: [];
}>();

const toast = useToast();

let nextKey = 1;

const transaction = ref<ITransaction | null>(null);
const rows = ref<SplitRow[]>([]);
const loading = ref(false);
const saving = ref(false);
const clearing = ref(false);
const loadError = ref<string | null>(null);
const generalError = ref<string | null>(null);
const showErrors = ref(false);
const confirmClearOpen = ref(false);
const clearCategoryId = ref<number | null>(null);

const hasExistingSplits = computed(() => (transaction.value?.splits?.length ?? 0) > 0);
const title = computed(() => hasExistingSplits.value ? "Editar reparto" : "Dividir movimiento");

const categoryOptions = computed<SelectOption<number | null>[]>(() =>
    props.categories.map((category) => ({ value: category.id, label: category.name }))
);

const makeRow = (categoryId: number | null = null, amount = ""): SplitRow => ({
    key: nextKey++,
    category_id: categoryId,
    amount,
});

const totalCents = computed(() => Math.round(Number(transaction.value?.amount ?? 0) * 100));

const amountCents = (row: SplitRow): number => {
    const value = Number(row.amount);
    return Number.isFinite(value) ? Math.round(value * 100) : 0;
};

const assignedCents = computed(() =>
    rows.value.reduce((sum, row) => sum + amountCents(row), 0)
);

const remainingCents = computed(() => totalCents.value - assignedCents.value);

const balanceLabel = computed(() => {
    if (remainingCents.value > 0) {
        return `Falta asignar ${formatCurrency(remainingCents.value / 100)}`;
    }
    if (remainingCents.value < 0) {
        return `Te pasaste por ${formatCurrency(Math.abs(remainingCents.value) / 100)}`;
    }
    return "El reparto cuadra con el total";
});

const balanceClass = computed(() => {
    if (remainingCents.value > 0) return "text-warning";
    if (remainingCents.value < 0) return "text-danger";
    return "text-success";
});

const hasAtMostTwoDecimals = (value: string): boolean => /^\d+(\.\d{1,2})?$/.test(value.trim());

const isValid = computed(() => {
    if (rows.value.length < 2) return false;

    const categoryIds = rows.value.map((row) => row.category_id);
    if (categoryIds.some((id) => id === null)) return false;
    if (new Set(categoryIds).size !== categoryIds.length) return false;

    return rows.value.every((row) => {
        const raw = String(row.amount ?? "").trim();
        return raw !== "" && hasAtMostTwoDecimals(raw) && amountCents(row) > 0;
    }) && assignedCents.value === totalCents.value;
});

const rowCategoryError = (index: number): string | undefined => {
    const row = rows.value[index];
    if (!row) return undefined;

    if (row.category_id === null) {
        return showErrors.value ? "Elige una categoría." : undefined;
    }

    const repeated = rows.value.some(
        (other, otherIndex) => otherIndex !== index && other.category_id === row.category_id
    );

    return repeated ? "Ya usaste esta categoría." : undefined;
};

const rowAmountError = (index: number): string | undefined => {
    const row = rows.value[index];
    if (!row) return undefined;

    const raw = String(row.amount ?? "").trim();
    if (raw === "") return showErrors.value ? "Ingresa un monto." : undefined;
    if (!hasAtMostTwoDecimals(raw)) return "Usa como máximo dos decimales.";
    if (amountCents(row) <= 0) return "El monto debe ser mayor que cero.";

    return undefined;
};

const remainderFor = (index: number): number => {
    const otherCents = rows.value.reduce(
        (sum, row, otherIndex) => otherIndex === index ? sum : sum + amountCents(row),
        0
    );

    return Math.max(0, totalCents.value - otherCents);
};

const useRemainder = (index: number): void => {
    const row = rows.value[index];
    if (!row) return;

    row.amount = (remainderFor(index) / 100).toFixed(2);
};

/**
 * Porcentaje derivado, nunca editado: la fuente de verdad es el monto. Se
 * redondea a un decimal y se muestra sin el `.0` para que 60 se lea 60%.
 */
const percentageFor = (row: SplitRow): string => {
    if (totalCents.value <= 0) return "0";

    return (Math.round((amountCents(row) / totalCents.value) * 1000) / 10)
        .toFixed(1)
        .replace(/\.0$/, "");
};

const addRow = (): void => {
    rows.value.push(makeRow());
};

const removeRow = (index: number): void => {
    if (rows.value.length <= 2) return;
    rows.value.splice(index, 1);
};

const initRows = (loaded: ITransaction): void => {
    const existing = loaded.splits ?? [];

    if (existing.length > 0) {
        rows.value = existing.map((split) => makeRow(split.category_id, Number(split.amount).toFixed(2)));
        return;
    }

    rows.value = [
        makeRow(loaded.category_id ?? null, ""),
        makeRow(null, ""),
    ];
};

const load = async (): Promise<void> => {
    loading.value = true;
    loadError.value = null;

    try {
        const { data } = await TransactionRepository.show(props.transactionId);
        transaction.value = data;
        initRows(data);
    } catch {
        loadError.value = "No pudimos cargar el movimiento.";
    } finally {
        loading.value = false;
    }
};

const save = async (): Promise<void> => {
    if (saving.value) return;

    if (!isValid.value) {
        showErrors.value = true;
        return;
    }

    saving.value = true;
    generalError.value = null;

    try {
        await TransactionRepository.setSplits(props.transactionId, rows.value.map((row) => ({
            category_id: row.category_id as number,
            amount: (amountCents(row) / 100).toFixed(2),
        })));

        toast.success("Reparto guardado");
        emit("saved");
        emit("close");
    } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 422) {
            const errors = error.response.data?.errors as Record<string, string[]> | undefined;
            generalError.value = errors
                ? Object.values(errors).flat()[0] ?? "Revisa el reparto."
                : "Revisa el reparto.";
        } else {
            generalError.value = "No pudimos guardar el reparto.";
        }
    } finally {
        saving.value = false;
    }
};

const openClear = (): void => {
    clearCategoryId.value = null;
    confirmClearOpen.value = true;
};

const clearSplit = async (): Promise<void> => {
    if (clearing.value) return;

    clearing.value = true;

    try {
        await TransactionRepository.clearSplits(props.transactionId, clearCategoryId.value);
        confirmClearOpen.value = false;
        toast.success(clearCategoryId.value !== null
            ? "Reparto eliminado y categoría asignada."
            : "Reparto eliminado. El movimiento quedó sin categoría.");
        emit("saved");
        emit("close");
    } catch {
        toast.error("No pudimos quitar el reparto.");
    } finally {
        clearing.value = false;
    }
};

onMounted(load);
</script>
