import { falloApi, simularApi } from "../test/simularApi";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "../App";
import articulos from "../data/blog.json";
import { guardarSesion } from "../utils/autenticacion";

beforeEach(() => localStorage.clear());

let restaurarApi;

afterEach(() => {
  cleanup();
  restaurarApi?.();
  restaurarApi = null;
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

function abrir(ruta) {
  cleanup();
  window.history.replaceState(null, "", ruta);
  render(<App />);
}

function simularFalloDeGuardado(clave) {
  const setItem = Storage.prototype.setItem;
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (key, valor) {
    if (key === clave) throw new DOMException("Almacenamiento lleno", "QuotaExceededError");
    setItem.call(this, key, valor);
  });
}

it("permite elegir la cantidad desde el catálogo y reintentar el pedido si la API lo rechaza", async () => {
  const producto = { id: 12, nombre: "Alimento de prueba", categoria: "Alimento", precio: 2500, imagen: "me004.jpg" };
  guardarSesion({ token: crearTokenPrueba(), usuario: { rol: "CLIENTE" } });
  let intentos = 0;
  restaurarApi = simularApi((config) => {
    if (config.url === "/v1/productos") return [producto];
    if (config.url === "/v1/productos/12") return producto;
    if (config.url === "/v1/compras" && config.method === "post") {
      expect(JSON.parse(config.data)).toEqual({
        detalles: [{ productoId: "12", nombre: producto.nombre, cantidad: 2, precioUnitario: 2500 }],
        medioPago: "EFECTIVO",
        claveSolicitud: expect.any(String),
      });
      if (++intentos === 1) throw falloApi(config, 409, "No se pudo guardar el pedido");
      return { id: 1 };
    }
  }, ({ url }) => url === "/v1/compras" ? 201 : 200);
  await act(async () => abrir("/productos"));
  await act(async () => fireEvent.click(screen.getByRole("link", { name: "Ver detalle" })));
  fireEvent.change(await screen.findByRole("spinbutton", { name: "Cantidad" }), { target: { value: "2" } });
  fireEvent.click(screen.getByRole("button", { name: "Añadir al carrito" }));

  abrir("/carrito");
  const continuar = screen.getByRole("button", { name: "Confirmar pedido" });
  fireEvent.click(continuar);
  expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo guardar el pedido");
  expect(screen.getByRole("heading", { name: "Carrito (2)" })).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem("carrito_san_marcos"))).toEqual([
    expect.objectContaining({ id: 12, cantidad: 2 }),
  ]);

  fireEvent.click(continuar);
  expect(await screen.findByRole("heading", { name: "¡Pedido confirmado!" })).toBeInTheDocument();
  await waitFor(() => expect(JSON.parse(localStorage.getItem("carrito_san_marcos"))).toEqual([]));
  expect(intentos).toBe(2);
}, 15000);

it("permite consultar el comprobante de un pedido guardado anteriormente en el navegador", async () => {
  guardarSesion({ token: crearTokenPrueba(), usuario: { id: 201, rol: "ADMIN" } });
  localStorage.setItem("solicitudes", JSON.stringify([
    { id: 6, servicio: "Pedido Tienda: Alimento de prueba (x2)", total: 5000, estado: "Pendiente" },
  ]));
  restaurarApi = simularApi(({ url }) => {
    if (url === "/v1/solicitudes") return [];
  });

  await act(async () => abrir("/admin/solicitudes"));
  const fila = screen.getByText("Pedido Tienda: Alimento de prueba (x2)").closest("tr");
  fireEvent.click(within(fila).getByRole("button", { name: "Ver comprobante" }));
  expect(await screen.findByText("Solicitud N° 6")).toBeInTheDocument();
  expect(screen.getByText("Pedido Tienda: Alimento de prueba (x2)")).toBeInTheDocument();
});

it("ofrece volver al catálogo cuando el identificador de producto es desconocido", async () => {
  restaurarApi = simularApi();
  guardarSesion({ token: crearTokenPrueba(), usuario: { rol: "CLIENTE" } });
  abrir("/producto/inexistente");
  expect(await screen.findByRole("heading", { name: "Producto no encontrado" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("link", { name: "Volver al catálogo" }));
  expect(await screen.findByRole("heading", { name: "Medicamentos y Vacunas" })).toBeInTheDocument();
});

it("abre el contenido del artículo seleccionado y permite cerrarlo", () => {
  abrir("/blog");
  const articulo = articulos[0];
  const tarjeta = screen.getByRole("heading", { name: articulo.titulo }).closest(".card");
  fireEvent.click(within(tarjeta).getByRole("button", { name: "Leer artículo" }));
  const dialogo = within(screen.getByRole("dialog"));
  expect(dialogo.getByRole("heading", { name: articulo.titulo })).toBeInTheDocument();
  expect(dialogo.getByText(articulo.contenido[0])).toBeInTheDocument();
  fireEvent.click(dialogo.getAllByRole("button", { name: "Cerrar" })[0]);
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("conserva los campos de contacto al fallar y confirma solo tras guardar", () => {
  abrir("/contacto");
  const datos = {
    Nombre: "Ana",
    Correo: "ana@ejemplo.cl",
    Motivo: "Consulta general",
    Mensaje: "Quisiera conocer el horario.",
  };
  for (const [etiqueta, value] of Object.entries(datos)) {
    fireEvent.change(screen.getByLabelText(etiqueta), { target: { value } });
  }
  const enviar = screen.getByRole("button", { name: "Enviar mensaje" });
  simularFalloDeGuardado("mensajes_contacto_veterinaria");
  fireEvent.click(enviar);
  expect(screen.getByRole("alert")).toHaveTextContent("No se pudo guardar tu mensaje");
  for (const [etiqueta, valor] of Object.entries(datos)) {
    expect(screen.getByLabelText(etiqueta)).toHaveValue(valor);
  }

  vi.restoreAllMocks();
  fireEvent.click(enviar);
  expect(screen.getByText("Tu mensaje se guardó en este navegador.")).toBeInTheDocument();
  expect(screen.getByLabelText("Mensaje")).toHaveValue("");
  expect(JSON.parse(localStorage.getItem("mensajes_contacto_veterinaria"))).toEqual([
    expect.objectContaining({ correo: datos.Correo, mensaje: datos.Mensaje }),
  ]);
});

it("actualiza el contador del carrito sin recargar la pagina", async () => {
  const producto = {
    id: 3,
    nombre: "Metrobay 250mg",
    categoria: "Antibióticos",
    precio: 3900,
    imagen: "me003.jpg",
    stock: 20,
  };

  restaurarApi = simularApi(({ url }) => {
    if (url === "/v1/productos") return [producto];
    if (url === "/v1/productos/3") return producto;
  });

  await act(async () => abrir("/producto/3"));

  const boton = await screen.findByRole("button", {
    name: "Añadir al carrito",
  });

  expect(
    screen.getByRole("link", { name: "Carrito (0)" })
  ).toBeInTheDocument();

  fireEvent.click(boton);

  expect(
    screen.getByRole("link", { name: "Carrito (1)" })
  ).toBeInTheDocument();

  fireEvent.click(boton);

  expect(
    screen.getByRole("link", { name: "Carrito (2)" })
  ).toBeInTheDocument();

  fireEvent.click(
    screen.getByRole("link", { name: "Carrito (2)" })
  );

  expect(
    screen.getByRole("heading", { name: "Carrito (2)" })
  ).toBeInTheDocument();

  expect(
    JSON.parse(localStorage.getItem("carrito_san_marcos"))
  ).toEqual([
    expect.objectContaining({ id: 3, cantidad: 2 }),
  ]);
});