import api from "./api";

const RUTA_MASCOTAS = "/v1/mascotas";

function opciones(token, signal) {
  return { headers: { Authorization: `Bearer ${token}` }, signal };
}

export async function listarHistorialClinico(mascotaId, token, signal) {
  const { data } = await api.get(
    `${RUTA_MASCOTAS}/${encodeURIComponent(mascotaId)}/historial`,
    opciones(token, signal),
  );
  return data;
}

export async function listarVacunasMascota(mascotaId, token, signal) {
  const { data } = await api.get(
    `${RUTA_MASCOTAS}/${encodeURIComponent(mascotaId)}/vacunas`,
    opciones(token, signal),
  );
  return data;
}

export async function obtenerAtencionClinica(atencionId, token, signal) {
  const { data } = await api.get(
    `/v1/atenciones/${encodeURIComponent(atencionId)}`,
    opciones(token, signal),
  );
  return data;
}
