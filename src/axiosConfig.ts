import axios from 'axios';
import type { AxiosInstance } from 'axios';

const apiClient: AxiosInstance = axios.create({
  baseURL: 'http://localhost:8000/', // Cambia esta URL a la de tu API
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // Tiempo de espera de la solicitud
});

apiClient.interceptors.request.use(
  (config) => {
    // Aquí puedes agregar el token o cualquier lógica previa a enviar la solicitud
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Manejo de errores de respuesta
    return Promise.reject(error);
  }
);

export default apiClient;
