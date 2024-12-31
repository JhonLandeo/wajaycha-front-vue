import type { ILogin } from "@/repositories/interfaces/ILogin";
import { defineStore } from "pinia";
import { ref } from "vue";

export const useAuthStore = defineStore('auth', () => {
    const auth = ref<ILogin | object>({}); // El estado inicial puede ser vacío o de tipo ILogin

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
