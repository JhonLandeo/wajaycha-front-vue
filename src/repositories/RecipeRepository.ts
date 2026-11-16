import apiClient from '@/axiosConfig';
import type { AxiosResponse } from 'axios';
import type { IRecipe, IRecipeDraft, IRecipePayload } from '@/interfaces/IShopping';

export default class RecipeRepository {
  static index(manage = false): Promise<AxiosResponse<{ data: IRecipe[] }>> {
    return apiClient.get('/shopping/recipes', { params: manage ? { manage: 1 } : {} });
  }

  static draft(idea: string, usePantry = false): Promise<AxiosResponse<{ data: IRecipeDraft }>> {
    return apiClient.post('/shopping/recipes/draft', { idea, use_pantry: usePantry }, { timeout: 60_000 });
  }

  static store(payload: IRecipePayload): Promise<AxiosResponse<{ data: IRecipe }>> {
    return apiClient.post('/shopping/recipes', payload);
  }

  static update(id: number, payload: IRecipePayload): Promise<AxiosResponse<{ data: IRecipe; copied?: boolean }>> {
    return apiClient.put(`/shopping/recipes/${id}`, payload);
  }

  static setEnabled(id: number, enabled: boolean): Promise<AxiosResponse<{ data: IRecipe }>> {
    return apiClient.patch(`/shopping/recipes/${id}/enabled`, { enabled });
  }

  static remove(id: number): Promise<AxiosResponse<{ status: string }>> {
    return apiClient.delete(`/shopping/recipes/${id}`);
  }
}
