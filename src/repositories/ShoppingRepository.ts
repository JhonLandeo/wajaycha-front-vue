import apiClient from "@/axiosConfig";
import type {
    IConsumptionHabitPayload,
    IPantryItemPayload,
    IProductPayload
} from "@/interfaces/IShopping";

/**
 * Every call of the `shopping/*` family. Answers come back untouched: the
 * shapes live in `IShopping` and are the API's own.
 */
export default class ShoppingRepository {
    /** The shared catalogue plus the products the user created. */
    static async products() {
        return await apiClient.get("/shopping/products");
    }

    static async storeProduct(product: IProductPayload) {
        return await apiClient.post("/shopping/products", product);
    }

    static async pantryItems() {
        return await apiClient.get("/shopping/pantry-items");
    }

    static async storePantryItem(item: IPantryItemPayload) {
        return await apiClient.post("/shopping/pantry-items", item);
    }

    static async updatePantryItem(id: number, item: IPantryItemPayload) {
        return await apiClient.put(`/shopping/pantry-items/${id}`, item);
    }

    static async deletePantryItem(id: number) {
        return await apiClient.delete(`/shopping/pantry-items/${id}`);
    }

    static async habits() {
        return await apiClient.get("/shopping/consumption-habits");
    }

    static async storeHabit(habit: IConsumptionHabitPayload) {
        return await apiClient.post("/shopping/consumption-habits", habit);
    }

    static async updateHabit(id: number, habit: IConsumptionHabitPayload) {
        return await apiClient.put(`/shopping/consumption-habits/${id}`, habit);
    }

    static async deleteHabit(id: number) {
        return await apiClient.delete(`/shopping/consumption-habits/${id}`);
    }

    /** Reading it can pin a category by name on the server: a GET with a side effect. */
    static async groceryBudgetLink() {
        return await apiClient.get("/shopping/grocery-budget-link");
    }

    static async updateGroceryBudgetLink(categoryId: number) {
        return await apiClient.put("/shopping/grocery-budget-link", { category_id: categoryId });
    }

    static async weeklyPlan() {
        return await apiClient.get("/shopping/weekly-plan");
    }
}
