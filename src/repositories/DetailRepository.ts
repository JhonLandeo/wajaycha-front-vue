import apiClient from "@/axiosConfig";

export default class DetailRepository{
    static async updateDetailForName(id: number, name: string ){
        return await apiClient.post("/update-detail-for-name", {name, id});
    }
}