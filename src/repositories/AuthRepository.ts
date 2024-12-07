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
    async login(email: string, password: string): Promise<boolean> {
        try {
            const res = await apiClient.post('/login', { email, password })
            this.jwt.value = res.data.token
            return true
        } catch (error) {
            console.log(error)
            return false
        }
    }
}