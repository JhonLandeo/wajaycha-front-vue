import { ref, type Ref } from 'vue';
import MealPlanRepository from '@/repositories/MealPlanRepository';
import type { IMealPlanEntry } from '@/interfaces/IShopping';

export interface IPreviewChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Chat que ajusta la propuesta del preview (ADR-0032).
 *
 * No aplica ni guarda nada: envía la propuesta actual junto con el mensaje y
 * recibe la propuesta completa ya modificada. El usuario sigue decidiendo con
 * "Aplicar semana".
 */
export function usePreviewChat() {
  const messages: Ref<IPreviewChatMessage[]> = ref([]);
  const sending = ref(false);
  const error: Ref<string | null> = ref(null);

  const send = async (
    weekStart: string,
    text: string,
    entries: IMealPlanEntry[]
  ): Promise<IMealPlanEntry[] | null> => {
    const message = text.trim();

    if (message === '' || sending.value) {
      return null;
    }

    sending.value = true;
    error.value = null;

    try {
      const { data } = await MealPlanRepository.chatPreview(weekStart, message, entries);
      const reply = data.data;

      messages.value = [
        ...messages.value,
        { role: 'user', content: message },
        { role: 'assistant', content: reply.reply }
      ];

      return reply.entries;
    } catch {
      error.value = 'No pudimos ajustar la propuesta. Intenta decirlo de otra forma.';
      return null;
    } finally {
      sending.value = false;
    }
  };

  const reset = () => {
    messages.value = [];
    sending.value = false;
    error.value = null;
  };

  return { messages, sending, error, send, reset };
}
