import apiClient from "@/axiosConfig";
import type { ISubCategoryStore } from "./interfaces/ISubCategory";
export default class SubCategory {
    static async index(params: object) {
        return await apiClient.get("/subcategories", { params });
    }

    static async store(subcategory: ISubCategoryStore) {
        return await apiClient.post("/subcategories", subcategory);
    }

    static async delete(id: number) {
        return await apiClient.delete(`/subcategories/${id}`);
    }

    static async update(id: number, subcategory: object) {
        return await apiClient.put(`/subcategories/${id}`, subcategory);
    }
}