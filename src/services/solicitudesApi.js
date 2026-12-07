import api from "./api";
import { crearCitaDto } from "../dto/solicitudDto";

const ruta = "/v1/solicitudes";

function opciones(token, signal) {
  return { headers: { Authorization: `Bearer ${token}` }, signal };
}

export async function listarCitasApi(token, signal) {
  const { data } = await api.get(ruta, opciones(token, signal));
  return data;
}

export async function obtenerCitaApi(id, token, signal) {
  const { data } = await api.get(`${ruta}/${encodeURIComponent(id)}`, opciones(token, signal));
  return data;
}

export async function crearCitaApi(datos, token, signal) {
  const { data } = await api.post(ruta, crearCitaDto(datos), opciones(token, signal));
  return data;
}

export async function cambiarEstadoCitaApi(id, datos, token) {
  const { data } = await api.patch(`${ruta}/${encodeURIComponent(id)}/estado`, datos, opciones(token));
  return data;
}

export async function eliminarCitaApi(id, token) {
  await api.delete(`${ruta}/${encodeURIComponent(id)}`, opciones(token));
}
