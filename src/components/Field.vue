<template>
  <div class="flex flex-col gap-1.5">
    <label v-if="label" :for="fieldId" class="text-sm font-semibold text-ink-soft">
      {{ label }}
      <span v-if="required" class="text-danger" aria-hidden="true">*</span>
    </label>

    <slot
      :id="fieldId"
      :described-by="describedBy"
      :invalid="Boolean(error)"
      :required="required" />

    <p v-if="error" :id="errorId" role="alert" class="text-xs font-medium text-danger">
      {{ error }}
    </p>
    <p v-else-if="hint" :id="hintId" class="text-xs text-ink-muted">
      {{ hint }}
    </p>
  </div>
</template>

<script lang="ts" setup>
import { computed, useId } from "vue";

const props = withDefaults(defineProps<{
  label?: string;
  inputId?: string;
  hint?: string;
  error?: string;
  required?: boolean;
}>(), {
  label: "",
  inputId: "",
  hint: "",
  error: "",
  required: false,
});

const generatedId = useId();
const fieldId = computed(() => props.inputId || `field-${generatedId}`);
const hintId = computed(() => `${fieldId.value}-hint`);
const errorId = computed(() => `${fieldId.value}-error`);

const describedBy = computed(() => {
  if (props.error) return errorId.value;
  if (props.hint) return hintId.value;
  return undefined;
});
</script>
