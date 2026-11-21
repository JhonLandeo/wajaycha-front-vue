<template>
  <section class="rounded-xl border border-line">
    <button type="button" class="flex w-full items-center justify-between gap-3 px-3 py-3 text-left"
      :aria-expanded="open" @click="open = !open">
      <div>
        <p class="text-sm font-bold text-ink">Ajustar esta propuesta por chat</p>
        <p class="text-2xs text-ink-muted">
          Pide cambios por día o comida. Nada se guarda hasta aplicar.
        </p>
      </div>
      <v-icon name="hi-chevron-down" scale="0.8" aria-hidden="true"
        class="shrink-0 text-action-strong transition-transform"
        :class="open ? 'rotate-180' : ''" />
    </button>

    <div v-if="open" class="border-t border-line-soft px-3 py-3">
      <div ref="log" class="max-h-56 space-y-2 overflow-y-auto pr-1" aria-live="polite">
        <p v-if="messages.length === 0" class="text-xs text-ink-muted">
          Prueba: “cambia la cena del martes por algo ligero” o “sube la proteína del almuerzo del jueves”.
        </p>
        <div v-for="(message, index) in messages" :key="`${message.role}-${index}`" class="flex"
          :class="message.role === 'user' ? 'justify-end' : 'justify-start'">
          <div class="max-w-[85%] rounded-2xl px-3 py-2 text-xs"
            :class="message.role === 'user' ? 'bg-action text-white' : 'bg-surface-hover text-ink'">
            <p class="whitespace-pre-line">{{ message.content }}</p>
          </div>
        </div>
        <p v-if="sending" class="text-xs font-semibold text-ink-muted">Ajustando la propuesta…</p>
      </div>

      <p v-if="error" role="alert" class="mt-2 text-xs font-semibold text-danger">{{ error }}</p>

      <form class="mt-3 flex gap-2" @submit.prevent="submit">
        <label :for="inputId" class="sr-only">Mensaje para ajustar la propuesta</label>
        <input :id="inputId" v-model="text" type="text"
          class="form-input min-h-11 min-w-0 flex-1 rounded-xl text-sm"
          placeholder="Ej. cambia la cena del martes por algo ligero" :disabled="sending" maxlength="500" />
        <Button type="submit" class="shrink-0 px-4"
          :disabled="sending || text.trim() === ''">
          {{ sending ? 'Enviando…' : 'Enviar' }}
        </Button>
      </form>
    </div>
  </section>
</template>

<script setup lang="ts">
import { nextTick, ref, useId, watch } from "vue";
import Button from "@/components/Button.vue";
import type { IPreviewChatMessage } from "@/composables/usePreviewChat";

const props = defineProps<{
  messages: IPreviewChatMessage[];
  sending: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  send: [text: string];
}>();

const inputId = useId();
const open = ref(false);
const text = ref("");
const log = ref<HTMLElement | null>(null);

watch(
  () => props.messages.length,
  async () => {
    await nextTick();
    if (log.value) {
      log.value.scrollTop = log.value.scrollHeight;
    }
  }
);

const submit = () => {
  const message = text.value.trim();
  if (message === "" || props.sending) return;

  emit("send", message);
  text.value = "";
};
</script>
