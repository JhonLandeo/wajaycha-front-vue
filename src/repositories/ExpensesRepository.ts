import apiClient from "@/axiosConfig";
import type { AxiosResponse } from "axios"; // Importar AxiosResponse solo como tipo
import type { Expense } from "@/types/Expense"; // Importar Expense solo como tipo

export default class ExpenseRepository {
    // Método para obtener todos los gastos
    static async getKpiData(): Promise<AxiosResponse<Expense[]>> {
        return apiClient.get<Expense[]>('/kpi-data');
    }

    static async getTopData(): Promise<AxiosResponse<Expense[]>> {
        return apiClient.get<Expense[]>('/top-data');
    }

    static async getHourlyData(): Promise<AxiosResponse<Expense[]>> {
        return apiClient.get<Expense[]>('/hourly-data');
    }

    static async getWeeklyData(): Promise<AxiosResponse<Expense[]>> {
        return apiClient.get<Expense[]>('/weekly-data');
    }

    static async getMonthlyData(): Promise<AxiosResponse<Expense[]>> {
        return apiClient.get<Expense[]>('/monthly-data');
    }
}
