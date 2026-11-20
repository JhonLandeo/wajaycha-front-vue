<template>
  <!--
    Una insignia y no texto de color a secas: el color solo no es información
    accesible, y "completado" en verde claro sobre blanco no llega al contraste
    mínimo. El texto ya dice el estado; el fondo solo lo acelera.
  -->
  <span
    class="inline-flex shrink-0 rounded-full border px-2 py-0.5 text-2xs font-bold uppercase tracking-widest"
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
    "border-success/30 bg-success/10 text-success",
  failed:
    "border-danger/30 bg-danger/10 text-danger",
  processing:
    "border-info/30 bg-info/10 text-info",
  pending:
    "border-warning/30 bg-warning/10 text-warning",
};

const FALLBACK =
  "border-line bg-surface-hover text-ink-muted";

const tone = computed(() => TONES[props.status] ?? FALLBACK);
</script>
