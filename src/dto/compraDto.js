export function toCompraRequestDTO(carrito, medioPago, claveSolicitud) {
  return {
    ...(medioPago ? { medioPago } : {}),
    ...(claveSolicitud ? { claveSolicitud } : {}),
    detalles: carrito.map((item) => ({
      productoId: String(item.id),
      nombre: item.nombre,
      cantidad: Number(item.cantidad),
      precioUnitario: Number(item.precio)
    }))
  };
}
