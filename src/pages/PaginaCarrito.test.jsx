// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CarritoProvider } from "../context/CarritoContext";
import {
  registrarCompra,
  crearCompraMercadoPago,
  consultarPagoMercadoPago,
  cancelarPagoMercadoPago,
  obtenerCompra
} from "../services/compraService";
import { obtenerToken, obtenerSesion } from "../utils/autenticacion";
import PaginaCarrito from "./PaginaCarrito";

vi.mock("../services/compraService", () => ({
  registrarCompra: vi.fn(),
  crearCompraMercadoPago: vi.fn(),
  consultarPagoMercadoPago: vi.fn(),
  cancelarPagoMercadoPago: vi.fn(),
  obtenerCompra: vi.fn()
}));

vi.mock("../utils/autenticacion", async (importOriginal) => ({
  ...await importOriginal(),
  obtenerToken: vi.fn(),
  obtenerSesion: vi.fn()
}));

vi.mock("../utils/imagenProducto", () => ({
  obtenerImagenProducto: () => "/producto.png"
}));

const producto = {
  id: "ME003",
  nombre: "Metrobay 250mg",
  precio: 3900,
  cantidad: 2
};

describe("PaginaCarrito", () => {
  let root;
  let contenedor;

  function montar() {
    act(() => {
      root.render(
        <MemoryRouter>
          <CarritoProvider>
            <PaginaCarrito />
          </CarritoProvider>
        </MemoryRouter>
      );
    });
  }

  function botonConfirmar() {
    return [...contenedor.querySelectorAll("button")]
      .find((boton) =>
        boton.textContent.includes("Confirmar pedido")
      );
  }

  async function confirmarPedido() {
    await act(async () => {
      botonConfirmar().click();
    });
  }

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    vi.resetAllMocks();
    localStorage.clear();

    localStorage.setItem(
      "carrito_san_marcos",
      JSON.stringify([producto])
    );

    obtenerToken.mockReturnValue("jwt-de-prueba");

    contenedor = document.createElement("div");
    document.body.appendChild(contenedor);
    root = createRoot(contenedor);
  });

  afterEach(() => {
    act(() => root.unmount());
    contenedor.remove();
    localStorage.clear();
  });

  it("muestra los productos del carrito", () => {
    montar();

    expect(contenedor.textContent).toContain("Metrobay 250mg");
    expect(contenedor.querySelector('nav a[href="/carrito"]').textContent).toContain("Carrito (2)");
  });

  it("impide confirmar un pedido sin iniciar sesion", async () => {
    obtenerToken.mockReturnValue(null);
    montar();

    await confirmarPedido();

    expect(registrarCompra).not.toHaveBeenCalled();
    expect(contenedor.textContent)
      .toContain("Debes iniciar sesión");
  });

  it("confirma el pedido y vacia el carrito", async () => {
    registrarCompra.mockResolvedValue({
      id: 1,
      estado: "PENDIENTE"
    });

    montar();
    await confirmarPedido();

    expect(registrarCompra).toHaveBeenCalledWith([producto], "EFECTIVO", expect.any(String));

    expect(contenedor.textContent)
      .toContain("¡Pedido confirmado!");

    expect(contenedor.querySelector('nav a[href="/carrito"]').textContent).toContain("Carrito (0)");

    expect(localStorage.getItem("carrito_san_marcos"))
      .toBe("[]");
  });

  it("conserva el carrito si el servidor devuelve un error", async () => {
    registrarCompra.mockRejectedValue({
      response: {
        status: 500,
        data: { mensaje: "Error del servidor" }
      }
    });

    montar();
    await confirmarPedido();

    expect(contenedor.textContent)
      .toContain("Error del servidor");

    expect(JSON.parse(
      localStorage.getItem("carrito_san_marcos")
    )).toEqual([producto]);
  });

  it("envia el medio seleccionado y muestra el total oficial", async () => {
    registrarCompra.mockResolvedValue({
      id: 42, estado: "PENDIENTE", total: 7000,
      medioPago: "TARJETA_SIMULADA", estadoPago: "SIMULADO"
    });
    montar();
    const selector = contenedor.querySelector("#medioPago");
    act(() => {
      selector.value = "TARJETA_SIMULADA";
      selector.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await confirmarPedido();
    expect(registrarCompra).toHaveBeenCalledWith([producto], "TARJETA_SIMULADA", expect.any(String));
    expect(contenedor.textContent).toContain("Pedido #42");
    expect(contenedor.textContent).toMatch(/Total oficial:.*7[.,]000/);
    expect(contenedor.textContent).toContain("Estado de pago: SIMULADO");
  });

  it("conserva el carrito cuando falta stock", async () => {
    registrarCompra.mockRejectedValue({
      response: { status: 409, data: { mensaje: "Stock insuficiente" } }
    });
    montar();
    await confirmarPedido();
    expect(contenedor.textContent).toContain("Stock insuficiente");
    expect(JSON.parse(localStorage.getItem("carrito_san_marcos"))).toEqual([producto]);
  });

  it("informa cuando la sesion no es valida", async () => {
    registrarCompra.mockRejectedValue({
      response: { status: 401 }
    });

    montar();
    await confirmarPedido();

    expect(contenedor.textContent)
      .toContain("Tu sesión no es válida");

    expect(JSON.parse(
      localStorage.getItem("carrito_san_marcos")
    )).toEqual([producto]);
  });

  it("evita solicitudes simultaneas", async () => {
    let resolver;

    registrarCompra.mockImplementation(
      () => new Promise((resolve) => {
        resolver = resolve;
      })
    );

    montar();

    const boton = botonConfirmar();

    act(() => {
      boton.click();
      boton.click();
    });

    expect(registrarCompra).toHaveBeenCalledTimes(1);
    expect(boton.disabled).toBe(true);

    await act(async () => {
      resolver({ id: 1, estado: "PENDIENTE" });
    });

    expect(contenedor.textContent)
      .toContain("¡Pedido confirmado!");
  });
});


describe("Mercado Pago", () => {
  let root;
  let contenedor;

  function montar() {
    act(() => {
      root.render(
        <MemoryRouter>
          <CarritoProvider>
            <PaginaCarrito />
          </CarritoProvider>
        </MemoryRouter>
      );
    });
  }

  function contador() {
    return contenedor.querySelector(
      'nav a[href="/carrito"]'
    ).textContent;
  }

  async function pulsar(texto) {
    const boton = [...contenedor.querySelectorAll("button")]
      .find(item => item.textContent.trim() === texto);

    expect(boton).toBeDefined();

    await act(async () => {
      boton.click();
    });
  }

  async function iniciarPago() {
    montar();

    const selector = contenedor.querySelector("#medioPago");

    act(() => {
      selector.value = "MERCADO_PAGO";
      selector.dispatchEvent(
        new Event("change", { bubbles: true })
      );
    });

    await pulsar("Pagar con Mercado Pago");
  }

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    vi.resetAllMocks();
    vi.stubEnv("VITE_MERCADO_PAGO_ENABLED", "true");

    localStorage.clear();
    sessionStorage.clear();

    localStorage.setItem(
      "carrito_san_marcos",
      JSON.stringify([producto])
    );

    obtenerToken.mockReturnValue("jwt-de-prueba");
    obtenerSesion.mockReturnValue({
      token: "jwt-de-prueba",
      usuario: { id: 1, rol: "CLIENTE" }
    });

    crearCompraMercadoPago.mockResolvedValue({
      compraId: 42,
      ordenId: "ORD-TEST",
      estado: "CREADA",
      checkoutUrl: "https://www.mercadopago.cl/checkout/test"
    });

    obtenerCompra.mockResolvedValue({
      id: 42,
      total: 7800,
      estadoPago: "PAGADO"
    });

    contenedor = document.createElement("div");
    document.body.appendChild(contenedor);
    root = createRoot(contenedor);
  });

  afterEach(() => {
    act(() => root.unmount());
    contenedor.remove();
    localStorage.clear();
    sessionStorage.clear();
    vi.unstubAllEnvs();
  });

  it("crea el pago sin vaciar el carrito", async () => {
    await iniciarPago();

    expect(crearCompraMercadoPago)
      .toHaveBeenCalledWith([producto], expect.any(String));

    expect(registrarCompra).not.toHaveBeenCalled();
    expect(contenedor.textContent).toContain("Pago pendiente");
    expect(contador()).toContain("Carrito (2)");

    expect(contenedor.querySelector(
      'a[href="https://www.mercadopago.cl/checkout/test"]'
    )).not.toBeNull();
  });

  it("conserva el carrito mientras el pago sigue pendiente", async () => {
    await iniciarPago();

    consultarPagoMercadoPago.mockResolvedValue({
      compraId: 42,
      estado: "CREADA",
      estadoPago: "PENDIENTE"
    });

    await pulsar("Verificar estado del pago");

    expect(contador()).toContain("Carrito (2)");
    expect(contenedor.textContent).toContain("Pago pendiente");
  });

  it("confirma el pago y actualiza el contador", async () => {
    await iniciarPago();

    consultarPagoMercadoPago.mockResolvedValue({
      compraId: 42,
      estado: "PAGADA",
      estadoPago: "PAGADO"
    });

    await pulsar("Verificar estado del pago");

    expect(contador()).toContain("Carrito (0)");
    expect(contenedor.textContent).toContain("Pedido #42");
    expect(contenedor.textContent).toContain("PAGADO");
    expect(contenedor.textContent).toMatch(/Total oficial:.*7[.,]800/);
  });

  it("conserva los productos si se cancela el pago", async () => {
    await iniciarPago();

    cancelarPagoMercadoPago.mockResolvedValue({
      compraId: 42,
      estado: "CANCELADA",
      estadoPago: "CANCELADO"
    });

    await pulsar("Cancelar pago");

    expect(contador()).toContain("Carrito (2)");
    expect(contenedor.querySelector("#medioPago")).not.toBeNull();
    expect(localStorage.getItem(
      "veterinaria_mercado_pago_1"
    )).toBeNull();
  });

  it("recupera un pago pendiente al volver al carrito", async () => {
    await iniciarPago();

    act(() => root.unmount());
    root = createRoot(contenedor);
    montar();

    expect(contenedor.textContent).toContain("Pago pendiente");
    expect(contador()).toContain("Carrito (2)");
    expect(crearCompraMercadoPago).toHaveBeenCalledTimes(1);
  });

  it("mantiene la confirmacion si falla la consulta del total", async () => {
    await iniciarPago();

    obtenerCompra.mockRejectedValue(
      new Error("Error de conexion")
    );

    consultarPagoMercadoPago.mockResolvedValue({
      compraId: 42,
      estado: "PAGADA",
      estadoPago: "PAGADO"
    });

    await pulsar("Verificar estado del pago");

    expect(contador()).toContain("Carrito (0)");
    expect(contenedor.textContent).toContain("Pedido #42");
    expect(contenedor.textContent).toContain(
      "Consulta el total oficial en Mis compras."
    );
  });
});
