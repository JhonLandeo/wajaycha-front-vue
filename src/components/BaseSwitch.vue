<template>
    <label class="inline-flex items-center cursor-pointer">
      <input
        type="checkbox"
        :checked="modelValue"
        @change="$emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
        class="sr-only peer checkbox"
      />
      <div
        class="relative w-11 h-6 bg-line peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-action/40 rounded-full peer
          peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full
          peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px]
          after:bg-surface after:border-line-strong after:border after:rounded-full after:h-5 after:w-5
          after:transition-all peer-checked:bg-action-solid">
      </div>
      <span v-if="label" class="ms-3 text-sm font-medium text-black-200">{{ label }}</span>
    </label>
  </template>
  
  <script lang="ts" setup>
  defineProps({
    modelValue: {
      type: Boolean,
      required: true
    },
    label: {
      type: String,
      default: ''
    }
  })
  
  defineEmits(['update:modelValue'])
  </script>
  