import apiClient from "@/axiosConfig";

export default class TransactionRepository {
    static async index(params: object) {
        return await apiClient.get("/transactions", {
            params
        });
    }
}