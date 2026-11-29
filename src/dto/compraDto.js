export function toCompraRequestDTO(carrito) {
  return {
    detalles: carrito.map((item) => ({
      productoId: String(item.id),
      nombre: item.nombre,
      cantidad: Number(item.cantidad),
      precioUnitario: Number(item.precio)
    }))
  };
}
