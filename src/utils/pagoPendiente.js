const PREFIJO = "veterinaria_mercado_pago_";

function claveUsuario(usuarioId) {
  if (usuarioId == null || String(usuarioId).trim() === "") {
    throw new Error("Se requiere identificar al usuario.");
  }

  return PREFIJO + encodeURIComponent(String(usuarioId));
}

export function obtenerPagoPendiente(usuarioId) {
  if (usuarioId == null) return null;

  try {
    return JSON.parse(
      localStorage.getItem(claveUsuario(usuarioId)) || "null"
    );
  } catch {
    return null;
  }
}

export function guardarPagoPendiente(usuarioId, pago) {
  localStorage.setItem(
    claveUsuario(usuarioId),
    JSON.stringify({
      ...pago,
      usuarioId: String(usuarioId)
    })
  );
}

export function eliminarPagoPendiente(usuarioId, claveSolicitud) {
  const pago = obtenerPagoPendiente(usuarioId);

  if (pago && pago.claveSolicitud === claveSolicitud) {
    localStorage.removeItem(claveUsuario(usuarioId));
  }
}

export function validarCheckoutUrl(url) {
  try {
    const destino = new URL(url);

    return destino.protocol === "https:" &&
      !destino.username &&
      !destino.password &&
      !destino.port &&
      (
        destino.hostname === "www.mercadopago.cl" ||
        destino.hostname === "mercadopago.cl"
      );
  } catch {
    return false;
  }
}
