import apiClient from '@/axiosConfig';
import type { AxiosResponse } from 'axios';
import type {
  IMealPlan,
  IMealPlanEntry,
  IMealPlanEntryPayload,
  IMealPlanSettings,
  IMealPlanSettingsPayload,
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

  static removeEntry(id: number): Promise<AxiosResponse<{ status: string }>> {
    return apiClient.delete(`/shopping/menu/entries/${id}`);
  }

  static shoppingList(weekStart: string): Promise<AxiosResponse<{ data: IWeeklyPlan }>> {
    return apiClient.get('/shopping/menu/shopping-list', { params: { week_start: weekStart } });
  }

  static suggest(weekStart: string): Promise<AxiosResponse<{ data: IMealPlan; source: 'ai' | 'fallback' }>> {
    return apiClient.post('/shopping/menu/suggest', {}, { params: { week_start: weekStart } });
  }
}
