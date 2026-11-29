// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CarritoProvider, useCarrito } from "./CarritoContext";

const producto = {
  id: "ME003",
  nombre: "Metrobay 250mg",
  precio: 3900
};

const segundoProducto = {
  id: "ME004",
  nombre: "Producto de prueba",
  precio: 2000
};

describe("CarritoContext", () => {
  let root;
  let contenedor;
  let contexto;

  function Consumidor() {
    contexto = useCarrito();
    return null;
  }

  function montar() {
    act(() => {
      root.render(
        <CarritoProvider>
          <Consumidor />
        </CarritoProvider>
      );
    });
  }

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    localStorage.clear();
    contenedor = document.createElement("div");
    document.body.appendChild(contenedor);
    root = createRoot(contenedor);
  });

  afterEach(() => {
    act(() => root.unmount());
    contenedor.remove();
    localStorage.clear();
  });

  it("inicia con el carrito vacio", () => {
    montar();

    expect(contexto.carrito).toEqual([]);
    expect(contexto.totalProductos).toBe(0);
    expect(contexto.totalPrecio).toBe(0);
  });

  it("agrega un producto al carrito", () => {
    montar();

    act(() => contexto.agregarAlCarrito(producto));

    expect(contexto.carrito).toHaveLength(1);
    expect(contexto.carrito[0].cantidad).toBe(1);
  });

  it("acumula cantidades del mismo producto", () => {
    montar();

    act(() => contexto.agregarAlCarrito(producto, 2));
    act(() => contexto.agregarAlCarrito(producto, 3));

    expect(contexto.carrito).toHaveLength(1);
    expect(contexto.carrito[0].cantidad).toBe(5);
  });

  it("actualiza la cantidad de un producto", () => {
    montar();

    act(() => contexto.agregarAlCarrito(producto));
    act(() => contexto.actualizarCantidad(producto.id, 4));

    expect(contexto.carrito[0].cantidad).toBe(4);
    expect(contexto.totalPrecio).toBe(15600);
  });

  it("elimina un producto del carrito", () => {
    montar();

    act(() => contexto.agregarAlCarrito(producto));
    act(() => contexto.eliminarDelCarrito(producto.id));

    expect(contexto.carrito).toEqual([]);
  });

  it("elimina el producto cuando su cantidad llega a cero", () => {
    montar();

    act(() => contexto.agregarAlCarrito(producto));
    act(() => contexto.actualizarCantidad(producto.id, 0));

    expect(contexto.carrito).toEqual([]);
  });

  it("calcula correctamente el total de varios productos", () => {
    montar();

    act(() => contexto.agregarAlCarrito(producto, 2));
    act(() => contexto.agregarAlCarrito(segundoProducto, 3));

    expect(contexto.totalProductos).toBe(5);
    expect(contexto.totalPrecio).toBe(13800);
  });

  it("vacia completamente el carrito", () => {
    montar();

    act(() => contexto.agregarAlCarrito(producto));
    act(() => contexto.agregarAlCarrito(segundoProducto));
    act(() => contexto.vaciarCarrito());

    expect(contexto.carrito).toEqual([]);
    expect(contexto.totalPrecio).toBe(0);
    expect(contexto.totalProductos).toBe(0);
    expect(localStorage.getItem("carrito_san_marcos")).toBe("[]");
  });

  it("guarda los productos en localStorage", () => {
    montar();

    act(() => contexto.agregarAlCarrito(producto, 2));

    const guardado = JSON.parse(
      localStorage.getItem("carrito_san_marcos")
    );

    expect(guardado).toEqual([
      { ...producto, cantidad: 2 }
    ]);
  });

  it("recupera los productos guardados en localStorage", () => {
    localStorage.setItem(
      "carrito_san_marcos",
      JSON.stringify([{ ...producto, cantidad: 3 }])
    );

    montar();

    expect(contexto.totalProductos).toBe(3);
    expect(contexto.totalPrecio).toBe(11700);
  });
});
