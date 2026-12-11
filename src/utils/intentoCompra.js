import { obtenerSesion } from "./autenticacion";

const CLAVE = "veterinaria_intento_compra";

function uuid() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join("-");
}

export function obtenerClaveCompra(carrito, medioPago) {
  const usuario = obtenerSesion()?.usuario;
  const firma = JSON.stringify([usuario?.id ?? usuario?.correo ?? null, medioPago,
    carrito.map(item => [String(item.id), Number(item.cantidad)]).sort((a,b) => a[0].localeCompare(b[0]))]);
  let anterior;
  try { anterior = JSON.parse(sessionStorage.getItem(CLAVE)); } catch { anterior = null; }
  if (anterior?.firma === firma && anterior?.clave) return anterior.clave;
  const clave = uuid();
  sessionStorage.setItem(CLAVE, JSON.stringify({ firma, clave }));
  return clave;
}

export function finalizarIntentoCompra(clave) {
  try {
    if (JSON.parse(sessionStorage.getItem(CLAVE))?.clave === clave) sessionStorage.removeItem(CLAVE);
  } catch { /* No impedir la confirmación de una compra registrada. */ }
}
