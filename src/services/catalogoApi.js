import api from "./api";

function opciones(token, signal) {
  return { headers: { Authorization: `Bearer ${token}` }, signal };
}

function recurso(ruta) {
  return {
    async listar(token, signal) {
      const { data } = await api.get(ruta, opciones(token, signal));
      return data;
    },
    async obtener(id, token, signal) {
      const { data } = await api.get(`${ruta}/${encodeURIComponent(id)}`, opciones(token, signal));
      return data;
    },
    async crear(datos, token) {
      const { data } = await api.post(ruta, datos, opciones(token));
      return data;
    },
    async actualizar(id, datos, token) {
      const { data } = await api.put(`${ruta}/${encodeURIComponent(id)}`, datos, opciones(token));
      return data;
    },
    async eliminar(id, token) {
      await api.delete(`${ruta}/${encodeURIComponent(id)}`, opciones(token));
    },
  };
}

export const productosApi = recurso("/v1/productos");
export const categoriasApi = recurso("/v1/categorias");
