import apiClient from "@/axiosConfig";
import type { AxiosResponse } from "axios";

export default class ReconciliationRepository {
    /** Suspected duplicates still awaiting a decision, for the authenticated user. */
    static async pending(): Promise<AxiosResponse> {
        return apiClient.get('/reconciliation-candidates');
    }

    /** Same movement: the API reconciles the pair and one side stops counting. */
    static async confirm(id: number): Promise<AxiosResponse> {
        return apiClient.post(`/reconciliation-candidates/${id}/confirm`);
    }

    /** Different movements: both keep counting, and the pair is never proposed again. */
    static async reject(id: number): Promise<AxiosResponse> {
        return apiClient.post(`/reconciliation-candidates/${id}/reject`);
    }

    /** What the system merged on its own, for the user to audit. */
    static async autoMerged(): Promise<AxiosResponse> {
        return apiClient.get('/reconciliation-candidates/auto-merged');
    }

    /** Separates a pair the system merged, putting both movements back in the totals. */
    static async undo(id: number): Promise<AxiosResponse> {
        return apiClient.post(`/reconciliation-candidates/${id}/undo`);
    }
}
