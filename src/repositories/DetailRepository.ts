import apiClient from "@/axiosConfig";

export default class DetailRepository{
    static async updateDetailForName(sub_category_id: number, name: string, isUpdateAll: boolean, transaction_id:  number ){
        return await apiClient.post("/update-detail-for-name", {name, sub_category_id, isUpdateAll, transaction_id});
    }
}