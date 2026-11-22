import apiClient from "@/axiosConfig";
import type { AxiosResponse } from "axios";
import type { ITransactionFilters, ITransactionUpdateDTO, ITransaction, ITransactionSplit, IPaginatedResponse } from "@/interfaces/ITransaction";

export default class TransactionRepository {
  static async index(params: ITransactionFilters): Promise<AxiosResponse<IPaginatedResponse<ITransaction>>> {
    return await apiClient.get("/transactions", {
      params,
    });
  }
  static async getSummaryByCategory(params: Record<string, unknown>): Promise<AxiosResponse> {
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
  static async setSplits(transactionId: number, splits: ITransactionSplit[]): Promise<AxiosResponse<ITransaction>> {
    return await apiClient.put(`/transactions/${transactionId}/splits`, {
      splits: splits.map(({ category_id, amount }) => ({ category_id, amount })),
    });
  }
  static async clearSplits(transactionId: number, categoryId: number | null = null): Promise<AxiosResponse<ITransaction>> {
    return await apiClient.delete(`/transactions/${transactionId}/splits`, {
      data: { category_id: categoryId },
    });
  }
  static async store(data: Partial<ITransaction>): Promise<AxiosResponse<ITransaction>> {
    return await apiClient.post("/transactions", data);
  }
  static async destroy(transactionId: number): Promise<AxiosResponse> {
    return await apiClient.delete(`/transactions/${transactionId}`);
  }
}
