import apiClient from "@/axiosConfig";

export default class TransactionRepository {
  static async index(params: object) {
    return await apiClient.get("/transactions", {
      params,
    });
  }
  static async getSummaryByCategory(params: object) {
    return await apiClient.get("/get-summary-by-category", {
      params,
    });
  }
  static async show(transactionId: number) {
    return await apiClient.get(`/transactions/${transactionId}`);
  }
  static async update(transactionId: number, data: object) {
    return await apiClient.put(`/transactions/${transactionId}`, data);
  }
  static async store(data: object) {
    return await apiClient.post("/transactions", data);
  }
  static async findSuggestions() {
    const response = await apiClient.post("/yape/find-suggestions");
    return response;
  }
  static async destroy(transactionId: number) {
    return await apiClient.delete(`/transactions/${transactionId}`);
  }
}
