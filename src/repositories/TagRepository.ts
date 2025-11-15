import apiClient from "@/axiosConfig";

export default class TagRepository {
  static async index() {
    return await apiClient.get("/tags");
  }
}
