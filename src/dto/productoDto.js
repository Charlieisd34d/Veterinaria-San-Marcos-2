export function crearProductoDto({ nombre, categoria, precio, stock, descripcion = "", imagen = "" }) {
  return {
    nombre: nombre?.trim(),
    categoria: categoria?.trim(),
    precio: Number(precio),
    stock: Number(stock),
    descripcion: descripcion.trim(),
    imagen: imagen.trim(),
  };
}
