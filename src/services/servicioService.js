import api from "./api";

const RUTA_SERVICIOS = "/v1/servicios";

function opcionesLectura(signal) {
  return { headers: { Authorization: false }, signal };
}

export async function listarServicios(signal) {
  const { data } = await api.get(RUTA_SERVICIOS, opcionesLectura(signal));
  return data;
}

export async function obtenerServicio(id, signal) {
  const { data } = await api.get(`${RUTA_SERVICIOS}/${encodeURIComponent(id)}`, opcionesLectura(signal));
  return data;
}

export async function consultarDisponibilidad(id, fecha, token, signal) {
  const { data } = await api.get(
    `${RUTA_SERVICIOS}/${encodeURIComponent(id)}/disponibilidad`,
    { headers: { Authorization: `Bearer ${token}` }, params: { fecha }, signal },
  );
  return data;
}
