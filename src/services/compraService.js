import api from "./api";
import { toCompraRequestDTO } from "../dtos/compraDto";

export async function registrarCompra(carrito) {
  const payload = toCompraRequestDTO(carrito);
  const respuesta = await api.post("/compras", payload);

  if (respuesta.status !== 201) {
    throw new Error("No se pudo confirmar el pedido.");
  }

  return respuesta.data;
}
