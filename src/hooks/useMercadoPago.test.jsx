// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  beforeEach, afterEach, describe, expect, it, vi
} from "vitest";

import { useMercadoPago } from "./useMercadoPago";

import {
  crearCompraMercadoPago,
  consultarPagoMercadoPago,
  cancelarPagoMercadoPago
} from "../services/compraService";

import {
  obtenerPagoPendiente
} from "../utils/pagoPendiente";

const { sesion } = vi.hoisted(() => ({
  sesion: {
    usuario: { id: 1, rol: "CLIENTE" }
  }
}));

vi.mock("./useSesion", () => ({
  useSesion: () => sesion
}));

vi.mock("../utils/autenticacion", () => ({
  obtenerSesion: () => sesion
}));

vi.mock("../services/compraService", () => ({
  crearCompraMercadoPago: vi.fn(),
  consultarPagoMercadoPago: vi.fn(),
  cancelarPagoMercadoPago: vi.fn()
}));

const carrito = [
  {
    id: "5",
    nombre: "Bravecto",
    precio: 18900,
    cantidad: 1
  }
];

const orden = {
  compraId: 42,
  ordenId: "ORD-TEST",
  checkoutUrl: "https://www.mercadopago.cl/checkout/test",
  estado: "CREADA"
};

describe("useMercadoPago", () => {
  let root;
  let contenedor;
  let hook;

  function Consumidor() {
    hook = useMercadoPago();
    return null;
  }

  function montar() {
    act(() => root.render(<Consumidor />));
  }

  async function iniciar() {
    await act(async () => {
      await hook.iniciarPago(carrito);
    });
  }

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    localStorage.clear();
    sessionStorage.clear();
    vi.resetAllMocks();

    sesion.usuario.id = 1;

    contenedor = document.createElement("div");
    document.body.appendChild(contenedor);
    root = createRoot(contenedor);

    crearCompraMercadoPago.mockResolvedValue(orden);
    montar();
  });

  afterEach(() => {
    act(() => root.unmount());
    contenedor.remove();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("crea y conserva una orden pendiente", async () => {
    await iniciar();

    expect(hook.pagoPendiente.compraId).toBe(42);
    expect(hook.pagoPendiente.estado).toBe("CREADA");
    expect(hook.pagoPendiente.detalles).toEqual([
      { productoId: "5", cantidad: 1 }
    ]);
  });

  it("no crea otra orden si ya existe una pendiente", async () => {
    await iniciar();
    await iniciar();

    expect(crearCompraMercadoPago).toHaveBeenCalledTimes(1);
  });

  it("reutiliza la clave si falla la conexion", async () => {
    crearCompraMercadoPago.mockRejectedValueOnce(
      new Error("Error de conexion")
    );

    await iniciar();

    const clave = obtenerPagoPendiente(1).claveSolicitud;

    expect(hook.error).toBe("Error de conexion");

    await iniciar();

    expect(crearCompraMercadoPago).toHaveBeenLastCalledWith(
      carrito, clave
    );

    expect(hook.pagoPendiente.compraId).toBe(42);
  });

  it("recupera una orden despues de remontar", async () => {
    await iniciar();

    act(() => root.unmount());
    root = createRoot(contenedor);
    montar();

    expect(hook.pagoPendiente.compraId).toBe(42);
  });

  it("consulta un pago acreditado", async () => {
    await iniciar();

    consultarPagoMercadoPago.mockResolvedValue({
      compraId: 42,
      estado: "PAGADA",
      estadoPago: "PAGADO"
    });

    let resultado;

    await act(async () => {
      resultado = await hook.consultarPago();
    });

    expect(resultado.estado).toBe("PAGADA");
    expect(resultado.estadoPago).toBe("PAGADO");
    expect(consultarPagoMercadoPago)
      .toHaveBeenCalledWith(42);
  });

  it("solicita la cancelacion de una orden", async () => {
    await iniciar();

    cancelarPagoMercadoPago.mockResolvedValue({
      compraId: 42,
      estado: "CANCELADA",
      estadoPago: "CANCELADO"
    });

    let resultado;

    await act(async () => {
      resultado = await hook.cancelarPago();
    });

    expect(resultado.estado).toBe("CANCELADA");
    expect(cancelarPagoMercadoPago)
      .toHaveBeenCalledWith(42);
  });

  it("rechaza enlaces de checkout externos", async () => {
    crearCompraMercadoPago.mockResolvedValue({
      ...orden,
      checkoutUrl: "https://ejemplo.com/pago"
    });

    await iniciar();

    expect(hook.pagoPendiente.checkoutUrl).toBeNull();
  });

  it("no elimina una orden sin confirmacion", async () => {
    await iniciar();

    const clave = hook.pagoPendiente.claveSolicitud;
    const aplicar = vi.fn();

    act(() => {
      expect(hook.finalizarPago(clave, aplicar)).toBe(false);
    });

    expect(aplicar).not.toHaveBeenCalled();
    expect(obtenerPagoPendiente(1)).not.toBeNull();
  });

  async function confirmarPago() {
    await iniciar();

    consultarPagoMercadoPago.mockResolvedValue({
      compraId: 42,
      estado: "PAGADA",
      estadoPago: "PAGADO"
    });

    await act(async () => {
      await hook.consultarPago();
    });

    return hook.pagoPendiente.claveSolicitud;
  }

  it("aplica el descuento antes de eliminar el pago", async () => {
    const clave = await confirmarPago();

    const aplicar = vi.fn(() => {
      expect(obtenerPagoPendiente(1)).not.toBeNull();
    });

    act(() => {
      expect(hook.finalizarPago(clave, aplicar)).toBe(true);
    });

    expect(aplicar).toHaveBeenCalledWith(
      [{ productoId: "5", cantidad: 1 }],
      clave
    );

    expect(obtenerPagoPendiente(1)).toBeNull();

    act(() => {
      expect(hook.finalizarPago(clave, aplicar)).toBe(false);
    });

    expect(aplicar).toHaveBeenCalledTimes(1);
  });

  it("conserva el carrito cuando se cancela el pago", async () => {
    await iniciar();

    cancelarPagoMercadoPago.mockResolvedValue({
      compraId: 42,
      estado: "CANCELADA",
      estadoPago: "CANCELADO"
    });

    await act(async () => {
      await hook.cancelarPago();
    });

    const clave = hook.pagoPendiente.claveSolicitud;
    const aplicar = vi.fn();

    act(() => {
      expect(hook.finalizarPago(clave, aplicar)).toBe(true);
    });

    expect(aplicar).not.toHaveBeenCalled();
    expect(obtenerPagoPendiente(1)).toBeNull();
  });

  it("conserva el intento si falla la persistencia del carrito", async () => {
    const clave = await confirmarPago();

    const aplicar = vi.fn(() => {
      throw new Error("Error de almacenamiento");
    });

    act(() => {
      expect(hook.finalizarPago(clave, aplicar)).toBe(false);
    });

    expect(obtenerPagoPendiente(1)).not.toBeNull();
    expect(hook.error).toBe("Error de almacenamiento");
  });

  it("rechaza la confirmacion de otra compra", async () => {
    await iniciar();

    consultarPagoMercadoPago.mockResolvedValue({
      compraId: 99,
      estado: "PAGADA",
      estadoPago: "PAGADO"
    });

    await act(async () => {
      expect(await hook.consultarPago()).toBeNull();
    });

    expect(obtenerPagoPendiente(1)).not.toBeNull();
    expect(hook.error).toBe(
      "La respuesta corresponde a otra compra."
    );
  });

  it("no crea una orden sin usuario identificado", async () => {
    sesion.usuario.id = null;
    montar();

    await iniciar();

    expect(crearCompraMercadoPago)
      .not.toHaveBeenCalled();

    expect(hook.error)
      .toBe("Debes iniciar sesión para continuar.");
  });
});
