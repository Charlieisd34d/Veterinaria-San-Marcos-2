import { beforeEach, describe, expect, it } from "vitest";
import { obtenerClaveCompra, finalizarIntentoCompra } from "./intentoCompra";

describe("identificador de compra", () => {
  beforeEach(() => { sessionStorage.clear(); localStorage.clear(); });
  const carrito = [{ id: 3, cantidad: 2 }];
  it("conserva la clave al reintentar", () => {
    const clave = obtenerClaveCompra(carrito, "EFECTIVO");
    expect(clave).toMatch(/^[0-9a-f-]{36}$/);
    expect(obtenerClaveCompra(carrito, "EFECTIVO")).toBe(clave);
  });
  it("genera otra clave al confirmar o modificar la compra", () => {
    const clave = obtenerClaveCompra(carrito, "EFECTIVO");
    finalizarIntentoCompra(clave);
    const nueva = obtenerClaveCompra(carrito, "EFECTIVO");
    expect(nueva).not.toBe(clave);
    expect(obtenerClaveCompra(carrito, "TARJETA_SIMULADA")).not.toBe(nueva);
  });
});
