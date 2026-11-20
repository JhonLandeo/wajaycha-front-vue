<template>
  <!--
    De las cinco columnas de la tabla, la única que se mira es el estado. El
    resto identifica el archivo, y eso cabe en dos renglones.

    La fila entera descarga porque descargar es la única acción que existe acá.
    Meterla detrás de una hoja de acciones sería un toque de más para llegar a
    lo mismo.
  -->
  <button
    type="button"
    class="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-surface-hover can-hover:hover:bg-surface-hover"
    :aria-label="`Descargar ${item.name}`"
    @click="emit('download')">
    <v-icon :name="icon" class="shrink-0 text-ink-faint" aria-hidden="true" />

    <div class="min-w-0 flex-1">
      <p class="truncate text-sm font-semibold text-ink">
        {{ item.name }}
      </p>
      <p class="mt-0.5 truncate text-xs text-ink-muted">
        {{ origin }}
      </p>
    </div>

    <ImportStatusBadge :status="item.status" :label="item.status_label" />
  </button>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import ImportStatusBadge from "@/views/import/components/ImportStatusBadge.vue";
import type { IImport } from "@/interfaces/IImport";
import { formatShortDate } from "@/utils/formatters";
import { fileIcon } from "@/utils/fileHelpers";

const props = defineProps<{
  item: IImport;
}>();

const emit = defineEmits<{ download: [] }>();

const icon = computed(() => fileIcon(props.item.extension));

/**
 * `financial_entity` y `payment_service` son excluyentes en la práctica —un
 * extracto viene de un banco, un reporte viene de Yape— pero los dos pueden
 * llegar nulos. Lo que quede se junta con la fecha, y si no queda nada la
 * fecha sola sigue identificando la importación.
 */
const origin = computed(() =>
  [props.item.payment_service, props.item.financial_entity, formatShortDate(props.item.created_at)]
    .filter(Boolean)
    .join(" · ")
);
</script>
