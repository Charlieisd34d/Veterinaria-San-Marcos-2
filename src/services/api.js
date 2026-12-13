import axios from "axios";
import { cerrarSesion, obtenerToken } from "../utils/autenticacion";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://54.211.12.168:8080/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = obtenerToken();
  if (token) config.headers.set("Authorization", `Bearer ${token}`, false);
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  const autorizacion = error.config?.headers?.get?.("Authorization")
    ?? error.config?.headers?.Authorization;
  if (error.response?.status === 401 && typeof autorizacion === "string" && autorizacion.startsWith("Bearer ")) {
    cerrarSesion(autorizacion.slice("Bearer ".length));
  }
  return Promise.reject(error);
});

export default api;
