<template>
  <slot v-if="loading" name="loading">
    <div
      class="flex flex-col items-center justify-center gap-3 py-8 text-center"
      role="status"
      aria-live="polite">
      <div class="h-8 w-8 animate-spin rounded-full border-b-2 border-action-solid motion-reduce:animate-none" />
      <p class="text-sm text-ink-muted">{{ loadingText }}</p>
    </div>
  </slot>

  <slot v-else-if="error" name="error" :message="error" :retry="retry">
    <div class="flex flex-col items-center justify-center gap-2 py-8 text-center" role="alert">
      <p class="text-sm font-semibold text-ink">{{ errorTitle }}</p>
      <p class="text-sm text-ink-muted">{{ error }}</p>
      <Button variant="outline" size="sm" class="mt-2" @click="retry">{{ retryLabel }}</Button>
    </div>
  </slot>

  <slot v-else-if="empty" name="empty">
    <EmptyState :title="emptyTitle" :description="emptyDescription" />
  </slot>

  <slot v-else />
</template>

<script lang="ts" setup>
import Button from "@/components/Button.vue";
import EmptyState from "@/components/EmptyState.vue";

withDefaults(defineProps<{
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  loadingText?: string;
  errorTitle?: string;
  retryLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}>(), {
  loading: false,
  error: null,
  empty: false,
  loadingText: "Cargando...",
  errorTitle: "No se pudo cargar",
  retryLabel: "Reintentar",
  emptyTitle: "Nada por aquí todavía",
  emptyDescription: "",
});

const emit = defineEmits<{
  (e: "retry"): void;
}>();

const retry = () => emit("retry");
</script>
