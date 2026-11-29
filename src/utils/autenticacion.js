import { ROLES, tieneRol } from "./permisos";

export const CLAVE_SESION = "admin_autenticado";

function leerVencimiento(token) {
  if (typeof token !== "string") return null;
  const partes = token.split(".");
  if (partes.length !== 3 || partes.some((parte) => !parte)) return null;
  try {
    const sesion = JSON.parse(localStorage.getItem(CLAVE_SESION));

    if (
      typeof sesion?.token === "string" &&
      sesion.token &&
      sesion.usuario?.rol
    ) {
      return sesion;
    }
  } catch {
    return null;
  }
}

function validarSesion(sesion) {
  const venceEn = leerVencimiento(sesion?.token);
  if (venceEn === null || venceEn <= Date.now() || typeof sesion?.usuario?.rol !== "string" || !sesion.usuario.rol) {
    return null;
  }
  return { token: sesion.token, usuario: sesion.usuario };
}

export function obtenerSesion() {
  try {
    return validarSesion(JSON.parse(localStorage.getItem(CLAVE_SESION)));
  } catch {
    return null;
  }
}

export function obtenerVencimientoSesion(token) {
  return leerVencimiento(token);
}

export function obtenerToken() {
  return obtenerSesion()?.token ?? null;
}

export function obtenerTokenAdmin() {
  const sesion = obtenerSesion();
  return tieneRol(sesion, [ROLES.ADMIN]) ? sesion.token : "";
}

export function estaAutenticado() {
  return Boolean(obtenerTokenAdmin());
}

export function guardarSesion(sesion, token = "") {
  const usuario = sesion.usuario ?? sesion;
  const tokenSesion = sesion.token || token;

  localStorage.setItem(
    CLAVE_SESION,
    JSON.stringify({ token: tokenSesion, usuario })
  );
}

export function guardarSesion(sesion) {
  const vigente = validarSesion(sesion);
  if (!vigente) return false;
  const serializada = JSON.stringify(vigente);
  if (localStorage.getItem(CLAVE_SESION) !== serializada) {
    localStorage.setItem(CLAVE_SESION, serializada);
    notificarCambioSesion();
  }
  return true;
}

export function cerrarSesion(tokenEsperado) {
  if (tokenEsperado !== undefined && obtenerSesion()?.token !== tokenEsperado) return;
  localStorage.removeItem(CLAVE_SESION);
  notificarCambioSesion();
}

export function limpiarSesionVencida() {
  if (localStorage.getItem(CLAVE_SESION) !== null && !obtenerSesion()) cerrarSesion();
}
