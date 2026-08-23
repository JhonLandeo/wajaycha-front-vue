<template>
  <!--
    Una insignia y no texto de color a secas: el color solo no es información
    accesible, y "completado" en verde claro sobre blanco no llega al contraste
    mínimo. El texto ya dice el estado; el fondo solo lo acelera.
  -->
  <span
    class="inline-flex shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest"
    :class="tone">
    {{ label }}
  </span>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import type { ImportStatus } from "@/interfaces/IImport";

const props = defineProps<{
  status: ImportStatus;
  label: string;
}>();

/**
 * Las cuatro claves son las cuatro de `App\Enums\ImportStatus`, y ninguna más.
 *
 * La versión anterior pintaba `error` y `canceled`, que el backend nunca
 * emite, y no pintaba `failed`, que es el que emite de verdad —5 filas en la
 * base—. O sea que la única fila que urge mirar era la única sin color.
 */
const TONES: Record<ImportStatus, string> = {
  completed:
    "border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-900/30 dark:text-green-400",
  failed:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-400",
  processing:
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  pending:
    "border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
};

const FALLBACK =
  "border-gray-200 bg-gray-50 text-gray-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400";

const tone = computed(() => TONES[props.status] ?? FALLBACK);
</script>
