import apiClient from "@/axiosConfig";
import type { ICategoryStore } from "@/interfaces/ICategory";
export default class CategoryRepository {
    static async index(params: object) {
        return await apiClient.get("/categories", { params });
    }

    static async all() {
        return await apiClient.get("/all-categories");
    }

    /** All categories, including parents that have children. */
    static async allTree() {
        return await apiClient.get("/all-categories", { params: { include_parents: 1 } });
    }

    static async store(category: ICategoryStore) {
        return await apiClient.post("/categories", category);
    }

    static async delete(id: number) {
        return await apiClient.delete(`/categories/${id}`);
    }

    static async update(id: number, category: ICategoryStore) {
        // `null`, never `undefined`: axios drops undefined keys, and an absent
        // `pareto_classification_id` reads on the API as "leave the band alone"
        // rather than "take this category out of every band".
        return await apiClient.put(`/categories/${id}`, {
            ...category,
            pareto_classification_id: category.pareto_classification_id || null
        });
    }

    static async patchPareto(id: number, paretoId: number | null) {
        return await apiClient.patch(`/categories/${id}/pareto`, {
            pareto_classification_id: paretoId
        });
    }

    static async show(id: number) {
        return await apiClient.get(`/categories/${id}`);
    }

    static async getRules(categoryId: number, params: object) {
        return await apiClient.get(`/categories/${categoryId}/rules`, { params });
    }

    static async getSuggestions(categoryId: number, params: object) {
        return await apiClient.get(`/categories/${categoryId}/suggestions`, { params });
    }

    static async syncRule(categoryId: number, params: object) {
        return await apiClient.post(`/categories/${categoryId}/sync`, params);
    }
}