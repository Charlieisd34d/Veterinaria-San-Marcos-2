import axios from "axios";
import { cerrarSesion } from "../utils/autenticacion";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

api.interceptors.request.use(
  (config) => {
    try {
      const headerExistente = typeof config.headers?.get === "function"
        ? config.headers.get("Authorization")
        : config.headers?.Authorization;
      if (headerExistente || headerExistente === false) return config;

      const sesionGuardada = localStorage.getItem("admin_autenticado");

      if (sesionGuardada) {
        const sesion = JSON.parse(sesionGuardada);

        if (sesion?.token) {
          config.headers.Authorization = `Bearer ${sesion.token}`;
        }
      }
    } catch {
      // Ignorar errores de lectura de la sesión.
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(undefined, (error) => {
  const autorizacion = error.config?.headers?.get?.("Authorization")
    ?? error.config?.headers?.Authorization;
  if (error.response?.status === 401 && typeof autorizacion === "string" && autorizacion.startsWith("Bearer ")) {
    cerrarSesion(autorizacion.slice("Bearer ".length));
  }
  return Promise.reject(error);
});

export default api;