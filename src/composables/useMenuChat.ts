import { computed, ref, type Ref } from 'vue';
import { useToast } from 'vue-toastification';
import MealPlanRepository from '@/repositories/MealPlanRepository';
import type {
  IMenuChatMessage,
  IMenuChatOperation
} from '@/interfaces/IShopping';

/**
 * Chat que ajusta el menú semanal (ADR-0020).
 *
 * Un turno devuelve operaciones, pero no las aplica: `apply` es una llamada
 * aparte que el usuario dispara después de ver el preview. El backend vuelve a
 * validar todo, así que este composable nunca es la autoridad del cambio.
 */
export function useMenuChat(onApplied: () => void | Promise<void>) {
  const toast = useToast();

  const messages: Ref<IMenuChatMessage[]> = ref([]);
  const preview: Ref<string[]> = ref([]);
  const operations: Ref<IMenuChatOperation[]> = ref([]);
  const loading = ref(false);
  const sending = ref(false);
  const applying = ref(false);
  const error: Ref<string | null> = ref(null);

  const hasPending = computed(() => operations.value.length > 0);

  const load = async (weekStart: string) => {
    loading.value = true;
    error.value = null;

    try {
      const { data } = await MealPlanRepository.chatHistory(weekStart);
      messages.value = data.data.messages;
      // The preview is deliberately not restored: applying without seeing the
      // diff would break the confirm-before-write rule.
      operations.value = [];
      preview.value = [];
    } catch {
      messages.value = [];
      error.value = 'No pudimos cargar la conversación.';
    } finally {
      loading.value = false;
    }
  };

  const send = async (weekStart: string, text: string): Promise<boolean> => {
    const message = text.trim();

    if (message === '' || sending.value) {
      return false;
    }

    sending.value = true;
    error.value = null;

    try {
      const { data } = await MealPlanRepository.sendChat(weekStart, message);
      const reply = data.data;

      messages.value = [
        ...messages.value,
        localMessage('user', message),
        localMessage('assistant', reply.reply, reply.operations)
      ];
      operations.value = reply.operations;
      preview.value = reply.preview;

      if (reply.source === 'fallback') {
        toast.warning('La IA no respondió; intenta decirlo de otra forma.');
      }

      return true;
    } catch {
      error.value = 'No pudimos enviar el mensaje.';
      return false;
    } finally {
      sending.value = false;
    }
  };

  const apply = async (weekStart: string): Promise<boolean> => {
    if (operations.value.length === 0 || applying.value) {
      return false;
    }

    applying.value = true;
    error.value = null;

    try {
      await MealPlanRepository.applyChat(weekStart, operations.value);

      messages.value = [
        ...messages.value,
        localMessage('assistant', 'Cambios aplicados al menú.')
      ];
      operations.value = [];
      preview.value = [];
      toast.success('Menú actualizado');
      await onApplied();

      return true;
    } catch {
      error.value = 'No pudimos aplicar los cambios.';
      return false;
    } finally {
      applying.value = false;
    }
  };

  return {
    messages,
    preview,
    operations,
    hasPending,
    loading,
    sending,
    applying,
    error,
    load,
    send,
    apply
  };
}

function localMessage(
  role: IMenuChatMessage['role'],
  content: string,
  operations: IMenuChatOperation[] = []
): IMenuChatMessage {
  return {
    id: 0,
    role,
    content,
    operations,
    created_at: null
  };
}
