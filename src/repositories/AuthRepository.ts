import { ref, type Ref } from "vue"
import apiClient from "@/axiosConfig";
import type { ILogin } from "@/repositories/interfaces/ILogin";
import { useAuthStore } from "@/stores/auth";
export default class AuthRepository {
    private jwt: Ref<string>
    private error: Ref<string>
    constructor() {
        this.jwt = ref('')
        this.error = ref('')
    }
    getJwt(): Ref<string> {
        return this.jwt
    }
    getError(): Ref<string> {
        return this.error
    }

    static async signUpUser(email: string, password: string, name: string, password_confirmation: string, last_name: string): Promise<boolean> {
        const params = {
            email,
            password,
            name,
            last_name,
            password_confirmation
        }
        try {
            const res = await apiClient.post('/register', params)
            if (res.data.token) {
                useAuthStore().setAuth(res.data)
                localStorage.setItem('token', res.data.token)
            }
            return Boolean(res.data.token)
        } catch (error) {
            console.log(error)
            return false
        }
    }

    static async login(email: string, password: string): Promise<boolean> {
        try {
            const res = await apiClient.post<ILogin>('/login', { email, password })
            if (res.data.token) {
                useAuthStore().setAuth(res.data)
                localStorage.setItem('token', res.data.token)
            }
            return Boolean(res.data.token)
        } catch (error) {
            console.log(error)
            return false
        }
    }



    static logout(): void {
        return localStorage.removeItem('token')
    }

    static isAuthenticated(): boolean {
        return !!localStorage.getItem('token')
    }
}