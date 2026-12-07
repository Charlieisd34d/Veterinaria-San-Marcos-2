import { productosApi } from "./catalogoApi";
import api from "./api";
import { crearProductoDto } from "../dto/productoDto";

export function listarProductos(token, signal) {
  return productosApi.listar(token, signal);
}

export function obtenerProducto(id, token, signal) {
  return productosApi.obtener(id, token, signal);
}

export function crearProducto(datos, token) {
  return productosApi.crear(crearProductoDto(datos), token);
}

export function actualizarProducto(id, cambios, token) {
  return productosApi.actualizar(id, crearProductoDto(cambios), token);
}

export function eliminarProducto(id, token) {
  return productosApi.eliminar(id, token);
}

export async function listarProductosCriticos(token, signal) {
  const { data } = await api.get("/v1/productos/criticos", {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
  return data;
}