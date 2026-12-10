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

export async function listarAvisosVacunacion(token, signal) {
  const { data } = await api.get("/v1/vacunas/avisos", opciones(token, signal));
  return data;
}

export async function obtenerAtencionClinica(atencionId, token, signal) {
  const { data } = await api.get(
    `/v1/atenciones/${encodeURIComponent(atencionId)}`,
    opciones(token, signal),
  );
  return data;
}

export async function crearAtencionClinica(mascotaId, datos, token, signal) {
  const { data } = await api.post(
    `${RUTA_MASCOTAS}/${encodeURIComponent(mascotaId)}/atenciones`,
    datos,
    opciones(token, signal),
  );
  return data;
}

export async function actualizarAtencionClinica(atencionId, datos, token, signal) {
  const { data } = await api.put(
    `/v1/atenciones/${encodeURIComponent(atencionId)}`,
    datos,
    opciones(token, signal),
  );
  return data;
}

export async function agregarMedicamentoClinico(atencionId, datos, token, signal) {
  const { data } = await api.post(
    `/v1/atenciones/${encodeURIComponent(atencionId)}/medicamentos`,
    datos,
    opciones(token, signal),
  );
  return data;
}

export async function agregarVacunaClinica(atencionId, datos, token, signal) {
  const { data } = await api.post(
    `/v1/atenciones/${encodeURIComponent(atencionId)}/vacunas`,
    datos,
    opciones(token, signal),
  );
  return data;
}

export async function anularMedicamentoClinico(atencionId, medicamentoId, datos, token, signal) {
  const { data } = await api.patch(
    `/v1/atenciones/${encodeURIComponent(atencionId)}/medicamentos/${encodeURIComponent(medicamentoId)}/anular`,
    datos,
    opciones(token, signal),
  );
  return data;
}

export async function anularVacunaClinica(atencionId, vacunaId, datos, token, signal) {
  const { data } = await api.patch(
    `/v1/atenciones/${encodeURIComponent(atencionId)}/vacunas/${encodeURIComponent(vacunaId)}/anular`,
    datos,
    opciones(token, signal),
  );
  return data;
}

export async function corregirMedicamentoClinico(atencionId, medicamentoId, datos, token, signal) {
  const { data } = await api.post(
    `/v1/atenciones/${encodeURIComponent(atencionId)}/medicamentos/${encodeURIComponent(medicamentoId)}/correcciones`,
    datos,
    opciones(token, signal),
  );
  return data;
}

export async function corregirVacunaClinica(atencionId, vacunaId, datos, token, signal) {
  const { data } = await api.post(
    `/v1/atenciones/${encodeURIComponent(atencionId)}/vacunas/${encodeURIComponent(vacunaId)}/correcciones`,
    datos,
    opciones(token, signal),
  );
  return data;
}
