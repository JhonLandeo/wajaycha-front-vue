<template>
  <!--
    Una fila, no una tarjeta. La diferencia no es estética: la tarjeta se
    dimensiona para que la mires de a una, y acá el trabajo es recorrer
    doscientos movimientos buscando uno. `min-h-14` (56px) es el objetivo
    táctil cómodo; todo lo que sobre de ahí es scroll que alguien tiene que
    hacer con el pulgar.
  -->
  <button
    type="button"
    class="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-surface-hover can-hover:hover:bg-surface-hover"
    :aria-label="accessibleName"
    @click="emit('select')">
    <div class="min-w-0 flex-1">
      <p class="truncate text-sm font-semibold text-ink">
        {{ transaction.detail_name }}
      </p>
      <p class="mt-0.5 truncate text-xs text-ink-muted">
        {{ formatShortDate(transaction.date_operation) }}
        <span aria-hidden="true">·</span>
        <span :class="categoryName ? '' : 'font-semibold text-warning'">
          {{ categoryName ?? "Sin categoría" }}
        </span>
      </p>
    </div>

    <!--
      `tabular-nums` alinea los dígitos en una grilla de ancho fijo. Sin eso el
      `1` es más angosto que el `8` y una columna de montos queda dentada: hay
      que LEER cada número en vez de compararlos de un vistazo, que es lo único
      que hace útil alinear a la derecha.
    -->
    <span
      class="shrink-0 text-sm font-bold tabular-nums"
      :class="isIncome ? 'text-success' : 'text-danger'">
      {{ signedAmount }}
    </span>

    <v-icon name="hi-chevron-right" class="shrink-0 text-ink-faint" aria-hidden="true" />
  </button>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import type { ITransaction } from "@/interfaces/ITransaction";
import { formatCurrency, formatShortDate } from "@/utils/formatters";

const props = defineProps<{
  transaction: ITransaction;
}>();

const emit = defineEmits<{ select: [] }>();

/**
 * El signo sale de `type_transaction`, NO de `amount`.
 *
 * En la base `amount` es siempre positivo — 6287 gastos, mínimo 0.00 — y el
 * backend no lo transforma. Un `amount > 0 ? verde : rojo` pinta de verde
 * hasta los gastos, que es exactamente lo que hace hoy la celda de la tabla.
 */
const isIncome = computed(() => props.transaction.type_transaction === "income");

const signedAmount = computed(
  () => `${isIncome.value ? "+" : "-"}${formatCurrency(Math.abs(Number(props.transaction.amount)))}`
);

const categoryName = computed(() => {
  const category = props.transaction.category;
  return category && "name" in category ? category.name : null;
});

/**
 * La fila entera es un botón, así que su nombre accesible es todo el texto de
 * adentro pegado. Sin esto un lector anuncia "Uber 12 ago · Sin categoría
 * -S/ 24.50" con el punto medio leído como símbolo.
 */
const accessibleName = computed(() =>
  [
    props.transaction.detail_name,
    signedAmount.value,
    categoryName.value ?? "sin categoría",
    formatShortDate(props.transaction.date_operation),
  ].join(", ")
);
</script>
