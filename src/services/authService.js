import api from "./api";

// Inicio de sesión
export async function iniciarSesion(dto) {
  const respuesta = await api.post("/v1/auth/login", dto, {
    headers: { Authorization: false },
  });
  return respuesta.data;
}

// Registro de usuarios
export async function registrarUsuario(dto) {
  const respuesta = await api.post("/v1/auth/registro", dto, {
    headers: { Authorization: false },
  });
  return respuesta.data;
}

export async function registrarAdministrador(dto, token) {
  const respuesta = await api.post("/v1/auth/admin/registro", dto, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return respuesta.data;
}

export async function consultarSesion(token, signal) {
  const respuesta = await api.get("/v1/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
  return respuesta.data;
}
