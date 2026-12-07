import api from "./api";

export async function listarUsuarios(token, signal) {
  const respuesta = await api.get("/v1/usuarios", {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });

  return respuesta.data;
}

export async function actualizarUsuario(id, dto, token) {
  const respuesta = await api.put(`/v1/usuarios/${id}`, dto, {
    headers: { Authorization: `Bearer ${token}` },
  });

  return respuesta.data;
}

export async function desactivarUsuario(id, token) {
  await api.patch(`/v1/usuarios/${id}/desactivar`, null, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function obtenerUsuario(id, token) {
  const respuesta = await api.get(`/v1/usuarios/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return respuesta.data;
}
