<template>
  <BaseBottomSheet title="Ajustar menú" description="Pídele cambios a la semana. Nada se aplica hasta que confirmes."
    @close="emit('close')">
    <div class="space-y-4 pb-2">
      <p v-if="loading" role="status" class="text-sm text-gray-500 dark:text-neutral-400">
        Cargando conversación…
      </p>

      <div v-else class="space-y-3" aria-live="polite">
        <p v-if="messages.length === 0" class="text-sm text-gray-500 dark:text-neutral-400">
          Prueba: “cambia el martes a algo con pollo” o “vacía el domingo”.
        </p>

        <div v-for="(message, index) in messages" :key="`${message.role}-${index}`" class="flex"
          :class="message.role === 'user' ? 'justify-end' : 'justify-start'">
          <div class="max-w-[85%] rounded-2xl px-3 py-2 text-sm"
            :class="message.role === 'user'
              ? 'bg-primary text-white'
              : 'bg-gray-100 text-gray-800 dark:bg-neutral-700 dark:text-neutral-100'">
            <p class="whitespace-pre-line">{{ message.content }}</p>
          </div>
        </div>
      </div>

      <div v-if="preview.length > 0" class="rounded-xl border border-primary/30 bg-primary/5 p-3">
        <p class="text-[10px] font-bold uppercase tracking-wider text-primaryDeep dark:text-primary">
          Cambios propuestos
        </p>
        <ul class="mt-2 space-y-1">
          <li v-for="item in preview" :key="item" class="text-sm text-gray-700 dark:text-neutral-300">
            • {{ item }}
          </li>
        </ul>
      </div>

      <p v-if="error" role="alert" class="text-xs font-semibold text-red-500">{{ error }}</p>
    </div>

    <template #actions>
      <form class="flex gap-2" @submit.prevent="submit">
        <label :for="messageId" class="sr-only">Mensaje para ajustar el menú</label>
        <input :id="messageId" v-model="text" type="text"
          class="form-input min-h-[44px] min-w-0 flex-1 rounded-xl text-sm"
          placeholder="Ej. cambia el martes a algo con pollo" :disabled="sending" maxlength="500" />
        <button type="submit"
          class="btn-primary min-h-[44px] shrink-0 rounded-xl px-4 text-sm font-bold disabled:opacity-50"
          :disabled="sending || text.trim() === ''">
          {{ sending ? 'Enviando…' : 'Enviar' }}
        </button>
      </form>

      <button v-if="hasPending" type="button"
        class="btn-outline min-h-[44px] w-full rounded-xl text-sm font-bold disabled:opacity-50"
        :disabled="applying" @click="emit('apply')">
        {{ applying ? 'Aplicando…' : 'Aplicar cambios' }}
      </button>
    </template>
  </BaseBottomSheet>
</template>

<script lang="ts" setup>
import { ref, useId } from 'vue';
import BaseBottomSheet from '@/components/BaseBottomSheet.vue';
import type { IMenuChatMessage } from '@/interfaces/IShopping';

const props = defineProps<{
  messages: IMenuChatMessage[];
  preview: string[];
  hasPending: boolean;
  loading: boolean;
  sending: boolean;
  applying: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'send', text: string): void;
  (e: 'apply'): void;
}>();

const messageId = useId();
const text = ref('');

const submit = () => {
  const message = text.value.trim();

  if (message === '' || props.sending) {
    return;
  }

  emit('send', message);
  text.value = '';
};
</script>
