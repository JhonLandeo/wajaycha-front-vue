import apiClient from "@/axiosConfig";
import type { IUpdateParams } from "@/views/transaction/interfaces/IUpdateParams.ts";

export default class DetailRepository {
  static async updateDetailForName(params: IUpdateParams) {
    return await apiClient.post("/update-detail-for-name", {
      ...params,
    });
  }
  static async index(params: object) {
    return await apiClient.get("/details", { params });
  }
  static async update(id: number, detail: object) {
    return await apiClient.put(`/details/${id}`, detail);
  }
  static async store(detail: object) {
    return await apiClient.post("/details", detail);
  }
}
