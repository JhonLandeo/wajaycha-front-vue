<template>
    <v-select
        class="modern-select"
        :class="{ 'modern-select--invalid': invalid }"
        :input-id="inputId"
        :options="options"
        :label="optionLabel"
        :reduce="reduceOption"
        :model-value="modelValue"
        :placeholder="placeholder"
        :clearable="clearable"
        :disabled="disabled"
        :taggable="taggable"
        :create-option="taggable ? createOption : undefined"
        :filter-by="filterBy"
        :aria-label="ariaLabel"
        @update:model-value="onChange" />
</template>

<script setup lang="ts" generic="T extends string | number | null">
export interface SelectOption<Value> {
    value: Value;
    label: string;
}

const props = withDefaults(defineProps<{
    modelValue: T;
    options: ReadonlyArray<SelectOption<T>>;
    inputId?: string;
    optionLabel?: string;
    placeholder?: string;
    clearable?: boolean;
    disabled?: boolean;
    ariaLabel?: string;
    invalid?: boolean;
    taggable?: boolean;
    reduce?: (option: SelectOption<T>) => T;
    filterBy?: (option: SelectOption<T>, label: string, search: string) => boolean;
}>(), {
    inputId: undefined,
    optionLabel: 'label',
    placeholder: undefined,
    clearable: false,
    disabled: false,
    ariaLabel: undefined,
    invalid: false,
    taggable: false
});

const emit = defineEmits<{
    'update:modelValue': [value: T];
}>();

const reduceOption = (option: SelectOption<T>): T =>
    props.reduce ? props.reduce(option) : option.value;

const createOption = (text: string): SelectOption<T> => ({
    value: text as T,
    label: text
});

const onChange = (value: T) => emit('update:modelValue', value);
</script>
