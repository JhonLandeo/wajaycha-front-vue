import apiClient from "@/axiosConfig";

export default class DetailRepository {
  static async updateDetailForName({
    sub_category_id = null,
    name = null,
    isUpdateAll = false,
    transaction_id = null,
    source_type = null,
    year = null,
    month = null,
  }) {
    return await apiClient.post("/update-detail-for-name", {
      name,
      sub_category_id,
      isUpdateAll,
      transaction_id,
      source_type,
      year,
      month,
    });
  }
  static async index(params: object) {
    return await apiClient.get("/details", { params });
  }
  static async update(id: number, detail: object) {
    return await apiClient.put(`/details/${id}`, detail);
  }
}
