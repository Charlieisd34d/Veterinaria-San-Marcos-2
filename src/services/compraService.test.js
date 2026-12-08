// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion } from "../utils/autenticacion";
import { registrarCompra } from "./compraService";
import { toCompraRequestDTO } from "../dto/compraDto";

const carrito = [
  {
    id: "ME003",
    nombre: "Metrobay 250mg",
    cantidad: 2,
    precio: 3900
  }
];

const respuestaCompra = {
  id: 1,
  estado: "PENDIENTE",
  total: 7800
};

describe("DTO de compras", () => {
  it("genera correctamente los detalles del pedido", () => {
    expect(toCompraRequestDTO(carrito)).toEqual({
      detalles: [
        {
          productoId: "ME003",
          nombre: "Metrobay 250mg",
          cantidad: 2,
          precioUnitario: 3900
        }
      ]
    });
  });

  it("convierte los identificadores numericos a texto", () => {
    const dto = toCompraRequestDTO([
      { ...carrito[0], id: 123 }
    ]);

    expect(dto.detalles[0].productoId).toBe("123");
  });

  it("convierte cantidades y precios a numeros", () => {
    const dto = toCompraRequestDTO([
      { ...carrito[0], cantidad: "2", precio: "3900" }
    ]);

    expect(dto.detalles[0].cantidad).toBe(2);
    expect(dto.detalles[0].precioUnitario).toBe(3900);
  });
});

describe("Servicio de compras", () => {
  let adapterOriginal;
  let responder;
  let token;

  beforeEach(() => {
    localStorage.clear();

    token = crearTokenPrueba();
    guardarSesion({ token, usuario: { id: 1, rol: "CLIENTE" } });

    adapterOriginal = api.defaults.adapter;
    responder = vi.fn();

    api.defaults.adapter = responder;
  });

  afterEach(() => {
    api.defaults.adapter = adapterOriginal;
    localStorage.clear();
  });

  it("registra una compra mediante POST", async () => {
    responder.mockImplementation(async (config) => ({
      config,
      data: respuestaCompra,
      status: 201,
      statusText: "Created",
      headers: {}
    }));

    expect(await registrarCompra(carrito))
      .toEqual(respuestaCompra);

    const [peticion] = responder.mock.lastCall;

    expect(peticion.method).toBe("post");
    expect(peticion.url).toBe("/v1/compras");

    expect(JSON.parse(peticion.data))
      .toEqual(toCompraRequestDTO(carrito));
  });

  it("envia el token JWT en la solicitud", async () => {
    responder.mockImplementation(async (config) => ({
      config,
      data: respuestaCompra,
      status: 201,
      statusText: "Created",
      headers: {}
    }));

    await registrarCompra(carrito);

    const [peticion] = responder.mock.lastCall;

    expect(peticion.headers.get("Authorization"))
      .toBe(`Bearer ${token}`);
  });

  it("rechaza una respuesta distinta de HTTP 201", async () => {
    responder.mockImplementation(async (config) => ({
      config,
      data: {},
      status: 200,
      statusText: "OK",
      headers: {}
    }));

    await expect(registrarCompra(carrito))
      .rejects.toThrow("No se pudo confirmar el pedido.");
  });

  it("propaga los errores del servidor", async () => {
    const error = {
      response: {
        status: 401,
        data: { mensaje: "Sesion no valida" }
      }
    };

    responder.mockRejectedValue(error);

    await expect(registrarCompra(carrito))
      .rejects.toEqual(error);
  });

  it("propaga los errores de conexion", async () => {
    responder.mockRejectedValue(
      new Error("Error de conexion")
    );

    await expect(registrarCompra(carrito))
      .rejects.toThrow("Error de conexion");
  });
});
