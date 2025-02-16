import axios from "axios";
import type { AxiosInstance } from "axios";
import AuthRepository from "./repositories/AuthRepository";
import { useToast } from "vue-toastification";

const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_APP_BACKEND_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 10000,
  withCredentials: true,
});

// Interceptor para inyectar dinámicamente el token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token"); // Recupera el token más reciente
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor para manejar respuestas y errores
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const toast = useToast();
      // Maneja errores específicos
      if (error.response.status === 401 || error.response.status === 403) {
        toast.error("Credenciales incorrectas");
        AuthRepository.logout(); // Cierra sesión solo en errores de autenticación
      } else if (error.response.status === 422) {
        toast.error(error.response.data.message);
      } else if (error.response.status === 500) {
        toast.error("Error interno del servidor");
      } else {
        console.error("Error de respuesta:", error.response.data);
      }
    } else if (error.code === "ECONNABORTED") {
      console.error("Request timed out");
    }
    return Promise.reject(error);
  }
);

export default apiClient;
