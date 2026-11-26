const imagenes = import.meta.glob('../assets/productos/*.jpg', {
  eager: true,
  import: 'default',
});

export function obtenerImagenProducto(imagen) {
  return imagenes[`../assets/productos/${imagen}`] ?? imagen;
}
