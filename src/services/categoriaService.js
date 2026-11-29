import { categoriasApi } from "./catalogoApi";

export function listarCategorias(token, signal) {
  return categoriasApi.listar(token, signal);
}

export function obtenerCategoria(id, token, signal) {
  return categoriasApi.obtener(id, token, signal);
}

export function crearCategoria(datos, token) {
  return categoriasApi.crear(datos, token);
}

export function actualizarCategoria(id, cambios, token) {
  return categoriasApi.actualizar(id, cambios, token);
}

export function eliminarCategoria(id, token) {
  return categoriasApi.eliminar(id, token);
}