<!--
    Confirmar un borrado. Una decision, asi que va en una hoja desde abajo y no
    en un dialogo de SweetAlert: el pulgar llega al tercio inferior.
-->
<template>
    <BaseBottomSheet :title="title" :description="description" @close="emit('close')">
        <template #actions>
            <button type="button"
                class="min-h-[44px] w-full rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="busy" @click="emit('confirm')">
                {{ busy ? 'Eliminando…' : 'Eliminar' }}
            </button>
            <button type="button" class="btn-outline min-h-[44px] w-full rounded-xl text-sm font-bold" @click="emit('close')">
                Cancelar
            </button>
        </template>
    </BaseBottomSheet>
</template>

<script lang="ts" setup>
import BaseBottomSheet from "@/components/BaseBottomSheet.vue";

defineProps<{
    title: string;
    description?: string;
    busy: boolean;
}>();

const emit = defineEmits<{
    (e: 'close'): void;
    (e: 'confirm'): void;
}>();
</script>
