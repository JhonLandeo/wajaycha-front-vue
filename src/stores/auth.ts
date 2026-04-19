import type { ILogin } from "@/repositories/interfaces/ILogin";
import { defineStore } from "pinia";
import { ref, type Ref } from "vue";

export const useAuthStore = defineStore('auth', () => {
    const auth: Ref<ILogin | null> = ref(null);


    const setAuth = (data: ILogin | null) => {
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
