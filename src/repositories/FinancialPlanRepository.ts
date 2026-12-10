import apiClient from "@/axiosConfig";
import type { IFinancialPlan } from "@/interfaces/IRecap";

export default class FinancialPlanRepository {
  static async show() {
    return await apiClient.get<IFinancialPlan>("/financial-plan");
  }

  static async update(plan: IFinancialPlan) {
    return await apiClient.put<IFinancialPlan>("/financial-plan", plan);
  }
}
