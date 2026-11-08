import apiClient from '@/axiosConfig';
import type { AxiosResponse } from 'axios';
import type {
  IIncomeSource,
  IIncomeSourceClosePayload,
  IIncomeSourcePayload,
  IIncomeSourceVersionPayload,
} from '@/interfaces/IIncomeSource';

export default class IncomeSourceRepository {
  static index(): Promise<AxiosResponse<{ data: IIncomeSource[] }>> {
    return apiClient.get('/income-sources');
  }

  static store(payload: IIncomeSourcePayload): Promise<AxiosResponse<{ data: IIncomeSource }>> {
    return apiClient.post('/income-sources', payload);
  }

  static update(id: number, payload: Pick<IIncomeSourcePayload, 'name' | 'kind'>): Promise<AxiosResponse<{ data: IIncomeSource }>> {
    return apiClient.put(`/income-sources/${id}`, payload);
  }

  static addVersion(id: number, payload: IIncomeSourceVersionPayload): Promise<AxiosResponse<{ data: IIncomeSource }>> {
    return apiClient.post(`/income-sources/${id}/versions`, payload);
  }

  static close(id: number, payload: IIncomeSourceClosePayload): Promise<AxiosResponse<{ data: IIncomeSource }>> {
    return apiClient.post(`/income-sources/${id}/close`, payload);
  }

  static remove(id: number): Promise<AxiosResponse<{ status: string }>> {
    return apiClient.delete(`/income-sources/${id}`);
  }
}
