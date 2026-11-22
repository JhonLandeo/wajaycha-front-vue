import apiClient from "@/axiosConfig";
import type { AxiosResponse } from "axios";
import type { IRecurringChargeReport } from "@/interfaces/IRecurring";

export default class RecurringChargeRepository {
  static index(): Promise<AxiosResponse<{ data: IRecurringChargeReport }>> {
    return apiClient.get("/recurring");
  }
}
