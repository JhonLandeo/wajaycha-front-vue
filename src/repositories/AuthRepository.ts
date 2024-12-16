import { ref, type Ref } from "vue"
import apiClient from "@/axiosConfig";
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

    static async signUpUser(email: string, password: string, name: string, password_confirmation: string): Promise<any> {
        const params = {
            email,
            password,
            name,
            password_confirmation
        }
        try {
            const res = await apiClient.post('/register', params)
            return res
        } catch (error) {
            console.log(error)
            return false
        }
    }

    static async login(email: string, password: string): Promise<any> {
        try {
            const res = await apiClient.post('/login', { email, password })
            localStorage.setItem('token', res.data.token)
            return res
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