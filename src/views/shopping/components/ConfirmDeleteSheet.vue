<!--
    Confirmar un borrado. Una decision, asi que va en una hoja desde abajo y no
    en un dialogo de SweetAlert: el pulgar llega al tercio inferior.
-->
<template>
    <BaseBottomSheet :title="title" :description="description" @close="emit('close')">
        <template #actions>
            <Button variant="danger" block :disabled="busy" @click="emit('confirm')">
                {{ busy ? 'Eliminando…' : 'Eliminar' }}
            </Button>
            <Button variant="outline" type="button" class="min-h-11 w-full rounded-xl text-sm font-bold" @click="emit('close')">
                Cancelar
            </Button>
        </template>
    </BaseBottomSheet>
</template>

<script lang="ts" setup>
import BaseBottomSheet from "@/components/BaseBottomSheet.vue";
import Button from "@/components/Button.vue";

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
