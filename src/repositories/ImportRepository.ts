import apiClient from "@/axiosConfig";

export default class ImportRepository {
    static async index(params: object) {
        return await apiClient.get("/imports", {
            params
        })
    }

    static async store(formData: FormData){
        const response = await apiClient.post("/imports", formData, {
            headers: {
                'Content-Type': 'multipart/form-data', // Especificamos que estamos enviando FormData
            }
        });
        return response;
    }
}