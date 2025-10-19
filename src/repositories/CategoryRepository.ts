import apiClient from "@/axiosConfig";
import type { ISubCategoryStore } from "./interfaces/ISubCategory";
export default class CategoryRepository {
    static async index(params: object) {
        return await apiClient.get("/categories", { params });
    }

    static async store(category: ISubCategoryStore) {
        return await apiClient.post("/categories", category);
    }

    static async delete(id: number) {
        return await apiClient.delete(`/categories/${id}`);
    }

    static async update(id: number, category: object) {
        return await apiClient.put(`/categories/${id}`, category);
    }
}