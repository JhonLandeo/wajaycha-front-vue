<template>
    <v-select
        class="modern-select"
        :class="{ 'modern-select--invalid': invalid }"
        :input-id="inputId"
        :options="options"
        label="label"
        :reduce="(option: SelectOption<T>) => option.value"
        :model-value="modelValue"
        :placeholder="placeholder"
        :clearable="clearable"
        :disabled="disabled"
        :aria-label="ariaLabel"
        @update:model-value="onChange" />
</template>

<script setup lang="ts" generic="T extends string | number | null">
export interface SelectOption<Value> {
    value: Value;
    label: string;
}

withDefaults(defineProps<{
    modelValue: T;
    options: ReadonlyArray<SelectOption<T>>;
    inputId?: string;
    placeholder?: string;
    clearable?: boolean;
    disabled?: boolean;
    ariaLabel?: string;
    invalid?: boolean;
}>(), {
    inputId: undefined,
    placeholder: undefined,
    clearable: false,
    disabled: false,
    ariaLabel: undefined,
    invalid: false
});

const emit = defineEmits<{
    'update:modelValue': [value: T];
}>();

const onChange = (value: T) => emit('update:modelValue', value);
</script>
