import { ROLES, tieneRol } from "./permisos";

export const CLAVE_SESION = "admin_autenticado";

function leerVencimiento(token) {
  if (typeof token !== "string") return null;
  const partes = token.split(".");
  if (partes.length !== 3 || partes.some((parte) => !parte)) return null;
  try {
    const payload = JSON.parse(atob(partes[1].replaceAll("-", "+").replaceAll("_", "/")));
    if (typeof payload.exp !== "number") return null;
    const venceEn = payload.exp * 1000;
    return Number.isSafeInteger(venceEn) ? venceEn : null;
  } catch {
    return null;
  }
}

function validarSesion(sesion) {
  const venceEn = leerVencimiento(sesion?.token);
  if (venceEn === null || venceEn <= Date.now()) return null;
  if (typeof sesion?.usuario?.rol !== "string" || !sesion.usuario.rol) return null;
  return { token: sesion.token, usuario: sesion.usuario };
}

export function obtenerSesion() {
  try {
    return validarSesion(JSON.parse(localStorage.getItem(CLAVE_SESION)));
  } catch {
    return null;
  }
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
  const vigente = validarSesion({ token: tokenSesion, usuario });
  if (!vigente) return false;

  const serializada = JSON.stringify(vigente);
  if (localStorage.getItem(CLAVE_SESION) !== serializada) {
    localStorage.setItem(CLAVE_SESION, serializada);
    window.dispatchEvent(new StorageEvent("storage", { key: CLAVE_SESION }));
  }
  return true;
}

export function obtenerVencimientoSesion(token) {
  return leerVencimiento(token);
}

export function cerrarSesion(tokenEsperado) {
  if (tokenEsperado !== undefined && obtenerSesion()?.token !== tokenEsperado) return;
  localStorage.removeItem(CLAVE_SESION);
  window.dispatchEvent(new StorageEvent("storage", { key: CLAVE_SESION }));
}

export function limpiarSesionVencida() {
  if (localStorage.getItem(CLAVE_SESION) !== null && !obtenerSesion()) cerrarSesion();
}
