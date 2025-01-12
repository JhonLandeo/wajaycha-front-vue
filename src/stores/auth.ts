import type { ILogin } from "@/repositories/interfaces/ILogin";
import { defineStore } from "pinia";
import { ref, type Ref } from "vue";

export const useAuthStore = defineStore('auth', () => {
    const auth: Ref<ILogin> = ref({
        token: '',
        user: {
            created_at: '',
            email: '',
            email_verified_at: '',
            id: 0,
            name: '',
            updated_at: '',
        },
    });


    const setAuth = (data: ILogin) => {
        auth.value = data;
    };

    return {
        auth,
        setAuth,
    };
}, {
    persist: {
        pick: ['auth']
    },
});
