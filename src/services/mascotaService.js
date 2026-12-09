import api from "./api";

const RUTA = "/v1/mascotas";

function opciones(token, signal) {
  return { headers: { Authorization: `Bearer ${token}` }, signal };
}

export async function listarMascotas(token, signal, activos = true) {
  const { data } = await api.get(RUTA, { ...opciones(token, signal), params: { activos } });
  return data;
}

export async function obtenerMascota(id, token, signal) {
  const { data } = await api.get(`${RUTA}/${encodeURIComponent(id)}`, opciones(token, signal));
  return data;
}

export async function listarEspeciesMascota(token, signal) {
  const { data } = await api.get(`${RUTA}/especies`, opciones(token, signal));
  return data;
}

export async function crearMascota(datos, token) {
  const { data } = await api.post(RUTA, datos, opciones(token));
  return data;
}

export async function actualizarMascota(id, datos, token) {
  const { data } = await api.put(`${RUTA}/${encodeURIComponent(id)}`, datos, opciones(token));
  return data;
}

export async function desactivarMascota(id, token) {
  await api.patch(`${RUTA}/${encodeURIComponent(id)}/desactivar`, undefined, opciones(token));
}
