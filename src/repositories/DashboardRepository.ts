import apiClient from "@/axiosConfig";
import type { AxiosResponse } from "axios"; // Importar AxiosResponse solo como tipo
import type { IDashboardFilter } from "@/interfaces/IDashboard";

export default class DashboardRepository {
    static async getKpiData(params: IDashboardFilter): Promise<AxiosResponse> {
        return apiClient.post('/kpi-data', params);
    }

    static async getTopData(params: IDashboardFilter): Promise<AxiosResponse> {
        return apiClient.post('/top-data', params);
    }

    static async getMonthlyData(params: IDashboardFilter): Promise<AxiosResponse> {
        return apiClient.post('/monthly-data', params);
    }

    static async getTransactionByCategory(params: IDashboardFilter): Promise<AxiosResponse> {
        return apiClient.post('/transaction-by-category', params);
    }

    static async getPaceData(params: { year: number; month: number }): Promise<AxiosResponse> {
        return apiClient.post('/pace-data', params);
    }
}
