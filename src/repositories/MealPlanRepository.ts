import apiClient from '@/axiosConfig';
import type { AxiosResponse } from 'axios';
import type {
  IMealPlan,
  IMenuChatApplied,
  IMenuChatHistory,
  IMenuChatOperation,
  IMenuChatReply,
  IMenuSpending,
  IMealPlanEntry,
  IMealPlanLeftoverSource,
  IPreviewMenuChatReply,
  IMealPlanEntryPayload,
  IMealPlanSettings,
  IMealPlanSettingsPayload,
  MealType,
  IWeeklyPlan
} from '@/interfaces/IShopping';

export default class MealPlanRepository {
  static show(weekStart: string): Promise<AxiosResponse<{ data: IMealPlan }>> {
    return apiClient.get('/shopping/menu', { params: { week_start: weekStart } });
  }

  static updateSettings(payload: IMealPlanSettingsPayload): Promise<AxiosResponse<{ data: IMealPlanSettings }>> {
    return apiClient.put('/shopping/menu/settings', payload);
  }

  static saveEntry(payload: IMealPlanEntryPayload): Promise<AxiosResponse<{ data: IMealPlanEntry }>> {
    return apiClient.put('/shopping/menu/entries', payload);
  }

  static leftoverSources(
    planDate: string,
    mealType: MealType,
    entryId?: number
  ): Promise<AxiosResponse<{ data: IMealPlanLeftoverSource[] }>> {
    return apiClient.get('/shopping/menu/leftover-sources', {
      params: entryId
        ? { plan_date: planDate, meal_type: mealType, entry_id: entryId }
        : { plan_date: planDate, meal_type: mealType }
    });
  }

  static removeEntry(id: number): Promise<AxiosResponse<{ status: string }>> {
    return apiClient.delete(`/shopping/menu/entries/${id}`);
  }

  static reprogramEntry(id: number): Promise<AxiosResponse<{ data: IMealPlanEntry }>> {
    return apiClient.post(`/shopping/menu/entries/${id}/reprogram`, {});
  }

  static shoppingList(weekStart: string): Promise<AxiosResponse<{ data: IWeeklyPlan }>> {
    return apiClient.get('/shopping/menu/shopping-list', { params: { week_start: weekStart } });
  }

  static suggest(weekStart: string): Promise<AxiosResponse<{ data: IMealPlan; source: 'ai' | 'fallback' }>> {
    // La sugerencia hace dos llamadas de IA: proponer recetas y armar la
    // semana. El timeout global de 10 s es para el resto de la API.
    return apiClient.post('/shopping/menu/suggest', {}, { params: { week_start: weekStart }, timeout: 90_000 });
  }

  static previewSuggestion(weekStart: string, variation = 0): Promise<AxiosResponse<{ data: IMealPlan; source: 'ai' | 'fallback' }>> {
    return apiClient.post('/shopping/menu/suggest/preview', {}, {
      params: { week_start: weekStart, variation },
      timeout: 90_000
    });
  }

  static applySuggestion(weekStart: string, entries: IMealPlanEntry[]): Promise<AxiosResponse<{ status: string }>> {
    return apiClient.post('/shopping/menu/suggest/apply', { week_start: weekStart, entries }, { timeout: 30_000 });
  }

  static suggestAlternative(
    weekStart: string,
    date: string,
    meal: MealType,
    entries: IMealPlanEntry[]
  ): Promise<AxiosResponse<{ data: IMealPlanEntry }>> {
    return apiClient.post('/shopping/menu/suggest/alternative', { week_start: weekStart, date, meal, entries }, {
      timeout: 30_000
    });
  }

  static chatPreview(
    weekStart: string,
    message: string,
    entries: IMealPlanEntry[]
  ): Promise<AxiosResponse<{ data: IPreviewMenuChatReply }>> {
    return apiClient.post('/shopping/menu/suggest/chat', { week_start: weekStart, message, entries }, {
      timeout: 45_000
    });
  }

  static clearWeek(weekStart: string): Promise<AxiosResponse<{ status: string }>> {
    return apiClient.delete('/shopping/menu', { params: { week_start: weekStart } });
  }

  static clearDay(date: string): Promise<AxiosResponse<{ status: string }>> {
    return apiClient.delete('/shopping/menu/day', { params: { date } });
  }

  static swapDays(
    weekStart: string,
    dateA: string,
    dateB: string
  ): Promise<AxiosResponse<{ status: string }>> {
    return apiClient.post('/shopping/menu/swap-days', { week_start: weekStart, date_a: dateA, date_b: dateB });
  }

  static swapEntries(
    weekStart: string,
    dateA: string,
    dateB: string,
    meal: MealType
  ): Promise<AxiosResponse<{ status: string }>> {
    return apiClient.post('/shopping/menu/swap-entries', {
      week_start: weekStart,
      date_a: dateA,
      date_b: dateB,
      meal_type: meal
    });
  }

  static updateStatus(id: number, status: 'planned' | 'cooked' | 'leftover' | 'ate_out' | 'skipped'): Promise<AxiosResponse<{ data: IMealPlanEntry }>> {
    return apiClient.patch(`/shopping/menu/entries/${id}/status`, { status });
  }

  static spending(weekStart: string): Promise<AxiosResponse<{ data: IMenuSpending }>> {
    return apiClient.get('/shopping/menu/spending', { params: { week_start: weekStart } });
  }

  static chatHistory(weekStart: string): Promise<AxiosResponse<{ data: IMenuChatHistory }>> {
    return apiClient.get('/shopping/menu/chat', { params: { week_start: weekStart } });
  }

  static sendChat(weekStart: string, message: string): Promise<AxiosResponse<{ data: IMenuChatReply }>> {
    return apiClient.post('/shopping/menu/chat', { week_start: weekStart, message }, { timeout: 45_000 });
  }

  static applyChat(
    weekStart: string,
    operations: IMenuChatOperation[]
  ): Promise<AxiosResponse<{ data: IMenuChatApplied }>> {
    return apiClient.post('/shopping/menu/chat/apply', { week_start: weekStart, operations });
  }
}
