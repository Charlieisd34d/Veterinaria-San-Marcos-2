import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it } from "vitest";
import App from "../App";
import { falloApi, simularApi } from "../test/simularApi";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion, obtenerSesion } from "../utils/autenticacion";

let restaurarApi;
let token;

beforeEach(() => {
  localStorage.clear();
  token = crearTokenPrueba();
});

afterEach(() => {
  cleanup();
  restaurarApi?.();
  restaurarApi = null;
  window.history.replaceState(null, "", "/");
});

function abrir(ruta) {
  cleanup();
  window.history.replaceState(null, "", ruta);
  render(<App />);
}

it("permite a un visitante consultar el listado y el detalle sin enviar un token", async () => {
  const producto = { id: 9, nombre: "Collar", precio: 1500, imagen: "me004.jpg" };
  const rutas = [];
  restaurarApi = simularApi((config) => {
    rutas.push(config.url);
    expect(config.headers.toJSON()).not.toHaveProperty("Authorization");
    if (config.url === "/v1/productos") return [producto];
    if (config.url === "/v1/productos/9") return producto;
  });

  abrir("/productos");
  fireEvent.click(await screen.findByRole("link", { name: "Ver detalle" }));
  expect(await screen.findByRole("heading", { name: "Collar" })).toBeInTheDocument();
  expect(window.location.pathname).toBe("/producto/9");
  expect(rutas).toEqual(["/v1/productos", "/v1/productos/9"]);
  expect(localStorage.getItem("clientes")).toBeNull();
  expect(localStorage.getItem("solicitudes")).toBeNull();
});

it("requiere iniciar sesión para gestionar productos", () => {
  abrir("/admin/productos");
  expect(window.location.pathname).toBe("/iniciar-sesion");
  expect(screen.getByRole("heading", { name: "Iniciar sesión" })).toBeInTheDocument();
});

it("conserva la barra lateral al cambiar de módulo mientras revalida la sesión", async () => {
  const usuario = { id: 1, rol: "ADMIN" };
  guardarSesion({ token, usuario });
  let consultasSesion = 0;
  let confirmarSesion;
  const revalidacion = new Promise((resolver) => { confirmarSesion = resolver; });
  restaurarApi = simularApi(({ url }) => {
    if (url === "/v1/auth/me") return ++consultasSesion === 1 ? usuario : revalidacion;
    if (url === "/v1/categorias") return [{ id: 1, nombre: "Accesorios" }];
  });

  abrir("/admin/productos");
  await screen.findByText("No hay registros todavía.");
  expect(localStorage.getItem("clientes")).toBeNull();
  expect(localStorage.getItem("solicitudes")).toBeNull();
  const barraLateral = screen.getByRole("complementary");
  fireEvent.click(within(barraLateral).getByRole("button", { name: "Categorías" }));

  expect(window.location.pathname).toBe("/admin/categorias");
  expect(screen.getByText("Verificando sesión…")).toBeInTheDocument();
  expect(screen.getByRole("complementary")).toBe(barraLateral);
  expect(screen.queryByText("Accesorios")).not.toBeInTheDocument();

  confirmarSesion(usuario);
  expect(await screen.findByText("Accesorios")).toBeInTheDocument();
  expect(screen.getByRole("complementary")).toBe(barraLateral);
  expect(consultasSesion).toBe(2);
});

it("revalida el rol vigente y permite que Recepcionista consulte el catálogo", async () => {
  guardarSesion({ token, usuario: { id: 1, rol: "ADMIN" } });
  const recepcion = { id: 1, rol: "RECEPCIONISTA", activo: true };
  const urls = [];
  restaurarApi = simularApi((config) => {
    if (config.url === "/v1/auth/me") {
      expect(config.headers.get("Authorization")).toBe(`Bearer ${token}`);
    }
    if (config.url === "/v1/productos") {
      expect(config.headers.toJSON()).not.toHaveProperty("Authorization");
    }
    urls.push(config.url);
    if (config.url === "/v1/auth/me") return recepcion;
    if (config.url === "/v1/productos") return [{ id: 9, nombre: "Collar", precio: 1500 }];
  });

  abrir("/admin/usuarios");
  expect(await screen.findByRole("heading", { name: "Acceso denegado" })).toBeInTheDocument();
  expect(obtenerSesion()?.usuario).toEqual(recepcion);
  fireEvent.click(screen.getByRole("link", { name: "Volver al catálogo" }));
  expect(await screen.findByText("Collar")).toBeInTheDocument();
  expect(urls).toEqual(expect.arrayContaining(["/v1/auth/me", "/v1/productos"]));
});

it("permite reintentar una revalidación y cierra la sesión ante un 401", async () => {
  guardarSesion({ token, usuario: { id: 1, rol: "CLIENTE" } });
  let intentos = 0;
  restaurarApi = simularApi((config) => {
    if (config.url !== "/v1/auth/me") throw new Error("Petición inesperada");
    intentos++;
    if (intentos === 1) throw new Error("Red no disponible");
    throw falloApi(config, 401, "Cuenta desactivada");
  });

  abrir("/admin/productos");
  expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo verificar tu sesión");
  expect(obtenerSesion()?.token).toBe(token);
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  expect(await screen.findByRole("heading", { name: "Iniciar sesión" })).toBeInTheDocument();
  expect(obtenerSesion()).toBeNull();
});

it.each([
  { ruta: "/productos", botonNuevo: "Nuevo producto", datos: { Nombre: "Collar", Categoría: "Accesorios", Precio: "1500", Stock: "5" },
    dto: { nombre: "Collar", categoria: "Accesorios", precio: 1500, stock: 5, descripcion: "", imagen: "" } },
  { ruta: "/categorias", botonNuevo: "Nueva categoría", datos: { Nombre: "Accesorios", Descripción: "Productos para mascotas" },
    dto: { nombre: "Accesorios", descripcion: "Productos para mascotas" } },
])("administra $ruta con Bearer y conserva los datos ante un 409 de la API", async ({ ruta, botonNuevo, datos, dto }) => {
  guardarSesion({ token, usuario: { id: 1, rol: "ADMIN" } });
  let publicaciones = 0;
  const peticiones = [];
  restaurarApi = simularApi((config) => {
    expect(config.headers.get("Authorization")).toBe(`Bearer ${token}`);
    peticiones.push([config.method, config.url]);
    if (config.method === "post") {
      expect(JSON.parse(config.data)).toEqual(dto);
      if (++publicaciones === 1) throw falloApi(config, 409, "Ya existe un registro con ese nombre.");
      return { id: 10, ...dto };
    }
    if (config.method === "put") {
      expect(JSON.parse(config.data).nombre).toBe("Nombre actualizado");
      return { id: 10, ...dto, nombre: "Nombre actualizado" };
    }
    if (config.method === "delete") return null;
  });

  abrir(`/admin${ruta}`);
  await screen.findByText("No hay registros todavía.");
  fireEvent.click(screen.getByRole("button", { name: botonNuevo }));
  const dialogo = within(screen.getByRole("dialog"));
  for (const [etiqueta, value] of Object.entries(datos)) {
    fireEvent.change(dialogo.getByLabelText(etiqueta), { target: { value } });
  }
  const guardar = dialogo.getByRole("button", { name: "Guardar" });
  fireEvent.click(guardar);
  expect(await dialogo.findByRole("alert")).toHaveTextContent("Ya existe un registro");
  expect(dialogo.getByLabelText("Nombre")).toHaveValue(datos.Nombre);
  fireEvent.click(guardar);
  expect(await screen.findByRole("cell", { name: datos.Nombre })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Editar" }));
  const edicion = within(screen.getByRole("dialog"));
  fireEvent.change(edicion.getByLabelText("Nombre"), { target: { value: "Nombre actualizado" } });
  fireEvent.click(edicion.getByRole("button", { name: "Guardar" }));
  expect(await screen.findByRole("cell", { name: "Nombre actualizado" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Eliminar" }));
  await screen.findByText("No hay registros todavía.");
  const endpoint = `/v1${ruta}`;
  expect(peticiones).toEqual([
    ["get", "/v1/auth/me"], ["get", endpoint], ["post", endpoint], ["post", endpoint],
    ["put", `${endpoint}/10`], ["delete", `${endpoint}/10`],
  ]);
});
