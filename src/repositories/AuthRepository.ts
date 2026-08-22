import apiClient from "@/axiosConfig";
import type { ILogin } from "@/repositories/interfaces/ILogin";
import { useAuthStore } from "@/stores/auth";
export default class AuthRepository {
  static async signUpUser(
    email: string,
    password: string,
    name: string,
    password_confirmation: string,
    last_name: string,
    whatsapp_phone?: string,
  ): Promise<boolean> {
    const params = {
      email,
      password,
      name,
      last_name,
      password_confirmation,
      whatsapp_phone,
    };
    const res = await apiClient.post("/register", params);
    if (res.data.token) {
      useAuthStore().setAuth(res.data);
      localStorage.setItem("token", res.data.token);
    }
    return Boolean(res.data.token);
  }

  static async login(email: string, password: string): Promise<boolean> {
    const res = await apiClient.post<ILogin>("/login", { email, password });
    if (res.data.token) {
      useAuthStore().setAuth(res.data);
      localStorage.setItem("token", res.data.token);
    }
    return Boolean(res.data.token);
  }

  /**
   * Cambia el ID token que Google le dio al navegador por el JWT de la API.
   *
   * `credential` es el token de Google, no el nuestro: viaja una sola vez, el
   * backend verifica su firma y responde con el mismo `{ token, user }` que
   * `login`. Por eso el resto de la aplicación no distingue cómo entró alguien —
   * hay una sola sesión y un solo lugar donde se guarda.
   */
  static async loginWithGoogle(credential: string): Promise<boolean> {
    const res = await apiClient.post<ILogin>("/auth/google", { credential });
    if (res.data.token) {
      useAuthStore().setAuth(res.data);
      localStorage.setItem("token", res.data.token);
    }
    return Boolean(res.data.token);
  }

  static async logout(): Promise<boolean> {
    try {
      await apiClient.post("/logout");
    } catch (error) {
      console.error("Logout API error:", error);
    } finally {
      localStorage.removeItem("token");
      useAuthStore().setAuth(null);
    }
    return true;
  }

  static isAuthenticated(): boolean {
    return !!localStorage.getItem("token");
  }
}
