import apiClient from "@/axiosConfig";
import type { IAnnualRecapResponse } from "@/interfaces/IRecap";

export default class RecapRepository {
  static async index() {
    return await apiClient.get<IAnnualRecapResponse>("/recap");
  }

  static async show(year: number) {
    return await apiClient.get(`/recap/${year}`);
  }
}
