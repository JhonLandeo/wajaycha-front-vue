import apiClient from "@/axiosConfig";
import type { ICategoryStore } from "./interfaces/ICategory";
export default class CategoryRepository {
    static async index(params = {per_page: 0, page: 0}) {
        return await apiClient.get("/categories", { params });
    }

    static async store(category: ICategoryStore) {
        return await apiClient.post("/categories", category);
    }

    static async delete(id: number) {
        return await apiClient.delete(`/categories/${id}`);
    }

    static async update(id: number, category: number) {
        return await apiClient.put(`/categories/${id}`, category);
    }
}