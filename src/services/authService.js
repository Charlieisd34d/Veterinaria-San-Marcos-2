import api from "./api";
import {
  toLoginRequestDTO,
  toRegistroRequestDTO,
  fromAuthResponseDTO,
} from "../dtos/authDto";
import { fromUsuarioDTO } from "../dtos/usuarioDto";

// Inicio de sesión
export async function iniciarSesion(dto) {
  const respuesta = await api.post("/auth/login", dto);
  return respuesta.data;
}

// Registro de usuarios
export async function registrarUsuario(dto) {
  const respuesta = await api.post("/auth/registro", dto);
  return respuesta.data;
}

// Inicio de sesión con transformación DTO
export async function loginApi(credenciales) {
  const payload = toLoginRequestDTO(credenciales);
  const data = await iniciarSesion(payload);
  return fromAuthResponseDTO(data);
}

// Registro con transformación DTO
export async function registroApi(datosRegistro) {
  const payload = toRegistroRequestDTO(datosRegistro);
  const data = await registrarUsuario(payload);
  return fromUsuarioDTO(data);
}