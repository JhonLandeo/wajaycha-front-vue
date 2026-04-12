import apiClient from "@/axiosConfig";
import type { IParetoClassificationStore } from "./interfaces/IParetoClassification";
export default class ParetoClassificationRepository {
  static async index(params = { per_page: 0, page: 0 }) {
    return await apiClient.get("/pareto-classification", { params });
  }

  static async all() {
    return await apiClient.get("/all-pareto-classification");
  }

  static async store(pareto: IParetoClassificationStore) {
    return await apiClient.post("/pareto-classification", pareto);
  }

  static async delete(id: number) {
    return await apiClient.delete(`/pareto-classification/${id}`);
  }

  static async update(id: number, pareto: object) {
    return await apiClient.put(`/pareto-classification/${id}`, pareto);
  }

  static async show(id: number) {
    return await apiClient.get(`/pareto-classification/${id}`);
  }

  static async categories(id: number) {
    return await apiClient.get(`/pareto-classification/${id}/categories`);
  }
}
