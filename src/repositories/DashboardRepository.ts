import apiClient from "@/axiosConfig";
import type { AxiosResponse } from "axios"; // Importar AxiosResponse solo como tipo
import type { IDashboard } from "./interfaces/IDashboard";

export default class DashboardRepository {
    static async getKpiData(params: IDashboard): Promise<AxiosResponse> {
        return apiClient.post('/kpi-data', params);
    }

    static async getTopData(params: IDashboard): Promise<AxiosResponse> {
        return apiClient.post('/top-data', params);
    }

    static async getHourlyData(params: IDashboard): Promise<AxiosResponse> {
        return apiClient.post('/hourly-data', params);
    }

    static async getWeeklyData(params: IDashboard): Promise<AxiosResponse> {
        return apiClient.post('/weekly-data', params);
    }

    static async getMonthlyData(params: IDashboard): Promise<AxiosResponse> {
        return apiClient.post('/monthly-data', params);
    }

    static async getTransactionBySubcategory(params: IDashboard): Promise<AxiosResponse> {
        return apiClient.post('/transaction-by-sub-category', params);
    }
}
