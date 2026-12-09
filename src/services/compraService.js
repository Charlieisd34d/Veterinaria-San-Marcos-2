import api from "./api";
import { toCompraRequestDTO } from "../dto/compraDto";

export async function registrarCompra(carrito, medioPago, claveSolicitud) {
  const payload = toCompraRequestDTO(carrito, medioPago, claveSolicitud);
  const respuesta = await api.post("/v1/compras", payload);

  if (respuesta.status !== 201) {
    throw new Error("No se pudo confirmar el pedido.");
  }

  return respuesta.data;
}

export async function listarMisCompras() { return (await api.get("/v1/compras/mis-compras")).data; }
export async function obtenerCompra(id) { return (await api.get(`/v1/compras/${encodeURIComponent(id)}`)).data; }
