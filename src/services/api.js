import axios from "axios";
import { cerrarSesion } from "../utils/autenticacion";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080/api",
  timeout: 10000,
});

api.interceptors.response.use(undefined, (error) => {
  const autorizacion = error.config?.headers?.get?.("Authorization");
  if (error.response?.status === 401 && typeof autorizacion === "string" && autorizacion.startsWith("Bearer ")) {
    cerrarSesion(autorizacion.slice("Bearer ".length));
  }
  return Promise.reject(error);
});

export default api;
