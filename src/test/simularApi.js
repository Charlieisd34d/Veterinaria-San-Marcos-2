import api from "../services/api";
import { obtenerSesion } from "../utils/autenticacion";

export function simularApi(responder = () => undefined, estadoRespuesta = () => 200) {
  const anterior = api.defaults.adapter;
  api.defaults.adapter = async (config) => {
    const datos = await responder(config);
    const data = datos !== undefined ? datos
      : config.url === "/v1/auth/me" ? obtenerSesion()?.usuario
      : ["/v1/productos", "/v1/categorias"].includes(config.url) ? [] : undefined;
    if (data === undefined) throw new Error(`Petición sin respuesta simulada: ${config.method} ${config.url}`);
    return { config, data, status: estadoRespuesta(config), headers: {} };
  };
  return () => { api.defaults.adapter = anterior; };
}

export function falloApi(config, status, mensaje) {
  return Object.assign(new Error(mensaje), { config, response: { status, data: { mensaje } } });
}
