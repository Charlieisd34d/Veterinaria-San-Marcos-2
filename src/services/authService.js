import api from "./api";

export async function registrarUsuario(dto) {
  const respuesta = await api.post("/auth/registro", dto);
  return respuesta.data;
}

export async function iniciarSesion(dto) {
  const respuesta = await api.post("/auth/login", dto);
  return respuesta.data;
}

export async function registrarAdministrador(dto, token) {
  const respuesta = await api.post("/auth/admin/registro", dto, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return respuesta.data;
}
