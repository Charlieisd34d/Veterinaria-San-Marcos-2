// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";

import {
  obtenerPagoPendiente,
  guardarPagoPendiente,
  eliminarPagoPendiente,
  validarCheckoutUrl
} from "./pagoPendiente";

const pago = {
  compraId: 3,
  claveSolicitud: "clave-prueba",
  checkoutUrl: "https://www.mercadopago.cl/checkout/test",
  detalles: [{ productoId: "5", cantidad: 1 }]
};

describe("Persistencia de Mercado Pago", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("guarda y recupera una compra pendiente", () => {
    guardarPagoPendiente(1, pago);

    expect(obtenerPagoPendiente(1)).toEqual({
      ...pago,
      usuarioId: "1"
    });
  });

  it("separa las compras de distintos usuarios", () => {
    guardarPagoPendiente(1, pago);

    expect(obtenerPagoPendiente(2)).toBeNull();
  });

  it("elimina solamente el intento correspondiente", () => {
    guardarPagoPendiente(1, pago);

    eliminarPagoPendiente(1, "otra-clave");
    expect(obtenerPagoPendiente(1)).not.toBeNull();

    eliminarPagoPendiente(1, pago.claveSolicitud);
    expect(obtenerPagoPendiente(1)).toBeNull();
  });

  it("rechaza guardar pagos sin usuario", () => {
    expect(() => guardarPagoPendiente(null, pago))
      .toThrow();
  });

  it("tolera datos locales corruptos", () => {
    localStorage.setItem(
      "veterinaria_mercado_pago_1",
      "json-invalido"
    );

    expect(obtenerPagoPendiente(1)).toBeNull();
  });

  it("acepta el checkout oficial chileno", () => {
    expect(validarCheckoutUrl(pago.checkoutUrl)).toBe(true);
  });

  it("rechaza dominios externos", () => {
    expect(validarCheckoutUrl("https://ejemplo.com")).toBe(false);
    expect(validarCheckoutUrl(
      "https://mercadopago.cl.ejemplo.com"
    )).toBe(false);
  });

  it("rechaza protocolos inseguros", () => {
    expect(validarCheckoutUrl(
      "http://www.mercadopago.cl"
    )).toBe(false);

    expect(validarCheckoutUrl(
      "javascript:alert(1)"
    )).toBe(false);
  });
});
