import apiClient from "@/axiosConfig";

export default class ImportRepository {
  static async index(params: object) {
    return await apiClient.get("/imports", {
      params,
    });
  }

  static async store(formData: FormData) {
    const response = await apiClient.post("/imports", formData, {
      headers: {
        "Content-Type": "multipart/form-data", // Especificamos que estamos enviando FormData
      },
    });
    return response;
  }

  static async getBank() {
    const response = await apiClient.get("/get-bank");
    return response;
  }

  static async getService(){
    const response = await apiClient.get("/get-service")
    return response
  }

  static async storeYape(formData: FormData) {
    const response = await apiClient.post("/import-yape", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response;
  }

  static async download(id: number) {
    const response = await apiClient.get(`/imports/${id}/download`, {
      responseType: 'blob',
    });
    return response;
  }
}
