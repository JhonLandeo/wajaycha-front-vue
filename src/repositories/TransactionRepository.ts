import apiClient from "@/axiosConfig";

export default class TransactionRepository {
    static async index(params: object) {
        return await apiClient.get("/transactions", {
            params
        });
    }
    static async getSummaryBySubCategory(params: object) {
        return await apiClient.get("/get-summary-by-sub-category", {
            params
        });
    }
}