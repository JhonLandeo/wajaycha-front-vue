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
      <div class="flex items-center gap-1.5">
        <p class="truncate text-sm font-semibold text-ink">
          {{ transaction.detail_name }}
        </p>
        <!--
          Mismo identificador que la tabla de escritorio: el comercio ya tiene
          una regla aprendida (categorization_rules), y se muestra su categoría.
        -->
        <Badge v-if="transaction.has_rule" variant="info" class="shrink-0">
          <v-icon name="hi-check-circle" scale="0.7" aria-hidden="true" />
          {{ transaction.rule_category_name ?? 'Frecuente' }}
        </Badge>
      </div>
      <p class="mt-0.5 truncate text-xs text-ink-muted">
        {{ formatShortDate(transaction.date_operation) }}
        <span aria-hidden="true">·</span>
        <span :class="isSplit ? 'font-semibold text-action-strong' : categoryName ? '' : 'font-semibold text-warning'">
          {{ categoryLabel }}
        </span>
        <template v-if="isPiece">
          <span aria-hidden="true">·</span>
          <span>parte de {{ formatCurrency(Number(transaction.amount)) }}</span>
        </template>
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
import Badge from "@/components/Badge.vue";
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

/**
 * En un listado filtrado por categoría el backend envía `allocated_amount`: la
 * parte del movimiento que pertenece a esa categoría. Mostrar `amount` ahí
 * sobrestimaría la categoría con el ticket completo. `amount` sigue siendo la
 * referencia para editar el movimiento.
 */
const effectiveAmount = computed(
  () => props.transaction.allocated_amount ?? props.transaction.amount
);

const isPiece = computed(() => {
  const allocated = props.transaction.allocated_amount;
  return allocated != null && Number(allocated) !== Number(props.transaction.amount);
});

const signedAmount = computed(
  () => `${isIncome.value ? "+" : "-"}${formatCurrency(Math.abs(Number(effectiveAmount.value)))}`
);

const categoryName = computed(() => {
  const category = props.transaction.category;
  return category && "name" in category ? category.name : null;
});

/**
 * Una transacción repartida tiene `category_id` nulo, pero no está sin
 * categorizar. El listado manda `has_splits` para poder nombrarla bien en vez
 * de pintarla como un error de clasificación.
 */
const isSplit = computed(() => props.transaction.has_splits === true);

const categoryLabel = computed(() => {
  if (isSplit.value) return "Repartido";
  return categoryName.value ?? "Sin categoría";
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
    categoryLabel.value,
    ...(props.transaction.has_rule
      ? [`frecuente${props.transaction.rule_category_name ? `, ${props.transaction.rule_category_name}` : ""}`]
      : []),
    ...(isPiece.value
      ? [`parte de un movimiento de ${formatCurrency(Number(props.transaction.amount))}`]
      : []),
    formatShortDate(props.transaction.date_operation),
  ].join(", ")
);
</script>
