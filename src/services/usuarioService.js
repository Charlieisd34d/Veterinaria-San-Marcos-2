import api from "./api";
import {
  fromUsuarioDTO,
  fromUsuariosListDTO,
  toUpdateUsuarioRequestDTO,
} from "../dtos/usuarioDto";
import { toRegistroRequestDTO } from "../dtos/authDto";

export async function listarUsuarios(token, signal) {
  const respuesta = await api.get("/usuarios", {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });

  return respuesta.data;
}

export async function actualizarUsuario(id, dto, token) {
  const respuesta = await api.put(`/usuarios/${id}`, dto, {
    headers: { Authorization: `Bearer ${token}` },
  });

  return respuesta.data;
}

export async function desactivarUsuario(id, token) {
  await api.patch(`/usuarios/${id}/desactivar`, null, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function obtenerUsuariosApi() {
  const { data } = await api.get("/usuarios");
  return fromUsuariosListDTO(data);
}

export async function registrarUsuarioApi(datos) {
  const payload = toRegistroRequestDTO({
    nombre: datos.nombre,
    correo: datos.correo ?? datos.email,
    password: datos.password,
  });

  const { data } = await api.post("/auth/registro", payload);
  return fromUsuarioDTO(data);
}

export async function actualizarUsuarioApi(id, cambios) {
  const payload = toUpdateUsuarioRequestDTO(cambios);
  const { data } = await api.put(`/usuarios/${id}`, payload);
  return fromUsuarioDTO(data);
}

export async function desactivarUsuarioApi(id) {
  const { data } = await api.patch(`/usuarios/${id}/desactivar`, null);
  return data;
}
