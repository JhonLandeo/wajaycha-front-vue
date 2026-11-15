import apiClient from '@/axiosConfig';
import type { AxiosResponse } from 'axios';
import type { IRecipe, IRecipeDraft, IRecipePayload } from '@/interfaces/IShopping';

export default class RecipeRepository {
  static index(): Promise<AxiosResponse<{ data: IRecipe[] }>> {
    return apiClient.get('/shopping/recipes');
  }

  static draft(idea: string): Promise<AxiosResponse<{ data: IRecipeDraft }>> {
    return apiClient.post('/shopping/recipes/draft', { idea }, { timeout: 60_000 });
  }

  static store(payload: IRecipePayload): Promise<AxiosResponse<{ data: IRecipe }>> {
    return apiClient.post('/shopping/recipes', payload);
  }

  static update(id: number, payload: IRecipePayload): Promise<AxiosResponse<{ data: IRecipe }>> {
    return apiClient.put(`/shopping/recipes/${id}`, payload);
  }

  static remove(id: number): Promise<AxiosResponse<{ status: string }>> {
    return apiClient.delete(`/shopping/recipes/${id}`);
  }
}
