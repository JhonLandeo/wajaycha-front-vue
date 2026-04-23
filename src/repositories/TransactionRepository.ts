import apiClient from "@/axiosConfig";
import type { AxiosResponse } from "axios";
import type { ITransactionFilters, ITransactionUpdateDTO, ITransaction, IPaginatedResponse } from "@/interfaces/ITransaction";

export default class TransactionRepository {
  static async index(params: ITransactionFilters): Promise<AxiosResponse<IPaginatedResponse<ITransaction>>> {
    return await apiClient.get("/transactions", {
      params,
    });
  }
  static async getSummaryByCategory(params: any): Promise<AxiosResponse> {
    return await apiClient.get("/get-summary-by-category", {
      params,
    });
  }
  static async show(transactionId: number): Promise<AxiosResponse<ITransaction>> {
    return await apiClient.get(`/transactions/${transactionId}`);
  }
  static async update(transactionId: number, data: ITransactionUpdateDTO): Promise<AxiosResponse<ITransaction>> {
    return await apiClient.put(`/transactions/${transactionId}`, data);
  }
  static async store(data: Partial<ITransaction>): Promise<AxiosResponse<ITransaction>> {
    return await apiClient.post("/transactions", data);
  }
  static async findSuggestions(): Promise<AxiosResponse> {
    const response = await apiClient.post("/yape/find-suggestions");
    return response;
  }
  static async destroy(transactionId: number): Promise<AxiosResponse> {
    return await apiClient.delete(`/transactions/${transactionId}`);
  }
}
