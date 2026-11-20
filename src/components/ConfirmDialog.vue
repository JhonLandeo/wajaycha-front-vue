<template>
  <ModalDialog
    v-if="modelValue"
    :title="title"
    @close="cancel">
    <template #body>
      <p class="text-sm text-ink-muted">{{ message }}</p>
    </template>

    <template #footer>
      <div class="flex w-full flex-col gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" :disabled="loading" @click="cancel">
          {{ cancelText }}
        </Button>
        <Button
          :variant="tone === 'danger' ? 'danger' : 'primary'"
          :loading="loading"
          @click="emit('confirm')">
          {{ confirmText }}
        </Button>
      </div>
    </template>
  </ModalDialog>
</template>

<script lang="ts" setup>
import Button from "@/components/Button.vue";
import ModalDialog from "@/components/ModalDialog.vue";

type ConfirmTone = "danger" | "primary";

const props = withDefaults(defineProps<{
  modelValue: boolean;
  title: string;
  message: string;
  confirmText: string;
  cancelText?: string;
  tone?: ConfirmTone;
  loading?: boolean;
}>(), {
  cancelText: "Cancelar",
  tone: "danger",
  loading: false,
});

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
  (e: "confirm"): void;
  (e: "cancel"): void;
}>();

const cancel = () => {
  if (props.loading) return;
  emit("update:modelValue", false);
  emit("cancel");
};
</script>
