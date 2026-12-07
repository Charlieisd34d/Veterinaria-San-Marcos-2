export function crearCategoriaDto({ nombre, descripcion = "" }) {
  return {
    nombre: nombre?.trim(),
    descripcion: descripcion.trim(),
  };
}
