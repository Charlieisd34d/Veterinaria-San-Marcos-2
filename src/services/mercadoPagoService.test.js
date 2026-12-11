// @vitest-environment jsdom

import {
  afterEach, beforeEach, describe, expect, it, vi
} from "vitest";

import api from "./api";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion } from "../utils/autenticacion";
import {
  crearCompraMercadoPago,
  consultarPagoMercadoPago,
  cancelarPagoMercadoPago
} from "./compraService";

const carrito = [
  {
    id: 5,
    nombre: "Bravecto",
    cantidad: 1,
    precio: 18900
  }
];

const clave = "550e8400-e29b-41d4-a716-446655440000";

describe("Servicio de Mercado Pago", () => {
  let adapterOriginal;
  let responder;
  let token;

  beforeEach(() => {
    localStorage.clear();

    token = crearTokenPrueba();
    guardarSesion({
      token,
      usuario: { id: 1, rol: "CLIENTE" }
    });

    adapterOriginal = api.defaults.adapter;
    responder = vi.fn();
    api.defaults.adapter = responder;
  });

  afterEach(() => {
    api.defaults.adapter = adapterOriginal;
    localStorage.clear();
  });

  function simularRespuesta(data, status = 200) {
    responder.mockImplementation(async config => ({
      config,
      data,
      status,
      statusText: "OK",
      headers: {}
    }));
  }

  it("crea una orden con Mercado Pago", async () => {
    const orden = {
      compraId: 3,
      ordenId: "ORDTST123",
      checkoutUrl: "https://www.mercadopago.cl/checkout/test",
      estado: "CREADA"
    };

    simularRespuesta(orden, 201);

    expect(await crearCompraMercadoPago(carrito, clave))
      .toEqual(orden);

    const [peticion] = responder.mock.lastCall;

    expect(peticion.method).toBe("post");
    expect(peticion.url).toBe("/v1/compras/mercado-pago");

    expect(JSON.parse(peticion.data)).toEqual({
      medioPago: "MERCADO_PAGO",
      claveSolicitud: clave,
      detalles: [{
        productoId: "5",
        nombre: "Bravecto",
        cantidad: 1,
        precioUnitario: 18900
      }]
    });
  });

  it("envia el token JWT", async () => {
    simularRespuesta({ compraId: 3 }, 201);

    await crearCompraMercadoPago(carrito, clave);

    const [peticion] = responder.mock.lastCall;

    expect(peticion.headers.get("Authorization"))
      .toBe(`Bearer ${token}`);
  });

  it("consulta una compra pendiente", async () => {
    const estado = {
      compraId: 3,
      estado: "CREADA",
      estadoPago: "PENDIENTE"
    };

    simularRespuesta(estado);

    expect(await consultarPagoMercadoPago(3))
      .toEqual(estado);

    const [peticion] = responder.mock.lastCall;

    expect(peticion.method).toBe("get");
    expect(peticion.url)
      .toBe("/v1/compras/mercado-pago/3");
  });

  it("consulta una compra acreditada", async () => {
    const estado = {
      compraId: 3,
      estado: "PAGADA",
      estadoPago: "PAGADO"
    };

    simularRespuesta(estado);

    expect(await consultarPagoMercadoPago(3))
      .toEqual(estado);
  });

  it("solicita la cancelacion de una compra", async () => {
    const estado = {
      compraId: 3,
      estado: "CANCELADA",
      estadoPago: "CANCELADO"
    };

    simularRespuesta(estado);

    expect(await cancelarPagoMercadoPago(3))
      .toEqual(estado);

    const [peticion] = responder.mock.lastCall;

    expect(peticion.method).toBe("post");
    expect(peticion.url)
      .toBe("/v1/compras/mercado-pago/3/cancelar");
  });

  it("rechaza una creacion distinta de HTTP 201", async () => {
    simularRespuesta({}, 200);

    await expect(crearCompraMercadoPago(carrito, clave))
      .rejects.toThrow("No se pudo crear la orden");
  });

  it("propaga errores de stock", async () => {
    const error = {
      response: {
        status: 409,
        data: { mensaje: "Stock insuficiente" }
      }
    };

    responder.mockRejectedValue(error);

    await expect(crearCompraMercadoPago(carrito, clave))
      .rejects.toEqual(error);
  });

  it("propaga errores de conexion", async () => {
    responder.mockRejectedValue(
      new Error("Error de conexion")
    );

    await expect(crearCompraMercadoPago(carrito, clave))
      .rejects.toThrow("Error de conexion");
  });
});
