import { productosApi } from "./catalogoApi";

export function listarProductos(token, signal) {
  return productosApi.listar(token, signal);
}

export function obtenerProducto(id, token, signal) {
  return productosApi.obtener(id, token, signal);
}

export function crearProducto(datos, token) {
  return productosApi.crear(datos, token);
}

export function actualizarProducto(id, cambios, token) {
  return productosApi.actualizar(id, cambios, token);
}

export function eliminarProducto(id, token) {
  return productosApi.eliminar(id, token);
}