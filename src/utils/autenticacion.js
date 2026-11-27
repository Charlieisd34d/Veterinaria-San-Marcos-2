import { ROLES, tieneRol } from "./permisos";

export const CLAVE_SESION = "admin_autenticado";

function leerVencimiento(token) {
  if (typeof token !== "string") return null;
  const partes = token.split(".");
  if (partes.length !== 3 || partes.some((parte) => !parte)) return null;
  try {
    const { exp } = JSON.parse(atob(partes[1].replaceAll("-", "+").replaceAll("_", "/")));
    const venceEn = exp * 1000;
    return typeof exp === "number" && Number.isSafeInteger(venceEn) ? venceEn : null;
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

export function obtenerTokenAdmin() {
  const sesion = obtenerSesion();
  return tieneRol(sesion, [ROLES.ADMIN]) ? sesion.token : "";
}

export function estaAutenticado() {
  return Boolean(obtenerTokenAdmin());
}

function notificarCambioSesion() {
  window.dispatchEvent(new StorageEvent("storage", { key: CLAVE_SESION }));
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
