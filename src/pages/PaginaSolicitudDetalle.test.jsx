import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "../App";
import { falloApi, simularApi } from "../test/simularApi";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion, obtenerSesion } from "../utils/autenticacion";

const rutaCitas = "/v1/solicitudes";
const fechaHora = "2099-11-22T10:30";
let citas;
let productos;
let reporte;
let peticiones;
let restaurarApi;
let falloCancelacion;

function crearReporte() {
  return {
    solicitudes: {
      total: 0,
      pendientes: 0,
      confirmadas: 0,
      completadas: 0,
      canceladas: 0,
      reprogramadas: 0,
    },
    compras: {
      cantidad: 0,
      montoDeclarado: 0,
      montosVerificados: false,
      porEstado: [],
      productosMasComprados: [],
    },
    inventario: {
      productos: 0,
      unidadesEnStock: 0,
      productosCriticos: 0,
      umbralStockCritico: 15,
      valorInventarioReferencial: 0,
      categorias: 0,
    },
  };
}

function iniciarSesion(id, rol = "CLIENTE") {
  guardarSesion({
    token: crearTokenPrueba(Math.floor(Date.now() / 1000) + 3600 + id),
    usuario: { id, rol, nombre: `Cuenta ${id}`, correo: `cuenta-${id}@ejemplo.cl` },
  });
}

function abrir(ruta) {
  cleanup();
  window.history.replaceState(null, "", ruta);
  render(<App />);
}

beforeEach(() => {
  localStorage.clear();
  citas = [];
  productos = [];
  reporte = crearReporte();
  peticiones = [];
  falloCancelacion = null;
  restaurarApi = simularApi((config) => {
    const sesion = obtenerSesion();
    if (config.url === "/v1/servicios") return [{
      id: 1, codigo: "CONS-GEN", nombre: "Consulta general", categoria: "Consulta",
      especies: ["Perro", "Gato"], duracionMinutos: 30, precio: 25000,
      observaciones: "Evaluación integral", activo: true,
    }];
    if (config.url === "/v1/servicios/1") return { id: 1, codigo: "CONS-GEN", nombre: "Consulta general", categoria: "Consulta", especies: ["Perro", "Gato"], duracionMinutos: 30, precio: 25000, observaciones: "Evaluacion integral", activo: true };
    expect(config.headers.get("Authorization")).toBe(`Bearer ${sesion.token}`);
    if (config.url === "/v1/mascotas") return [{ id: 10, propietarioId: sesion.usuario.id, nombre: "Firulais", especie: "PERRO", sexo: "MACHO", activo: true }];
    if (config.url === "/v1/servicios/1/disponibilidad") return { servicioId: 1, fecha: config.params.fecha, zonaHoraria: "America/Santiago", duracionMinutos: 30, requiereCoordinacion: false, disponible: true, disponibilidadReal: true, horasInicio: ["10:30"] };
    if (config.url === "/v1/productos") return productos;
    if (config.url === "/v1/productos/criticos") return productos.filter(({ stock }) => stock <= 15);
    if (config.url === "/v1/usuarios") {
      return [{ id: 201, rol: "ADMIN" }, { id: 101, rol: "CLIENTE" }];
    }
    if (config.url === "/v1/reportes") return reporte;
    if (!config.url.startsWith(rutaCitas)) return;

    const { id: clienteId, rol, nombre: clienteNombre, correo: clienteCorreo } = sesion.usuario;
    const propias = rol === "CLIENTE";
    const datos = config.data ? JSON.parse(config.data) : undefined;
    peticiones.push({ metodo: config.method, ruta: config.url, datos });
    if (config.url === rutaCitas) {
      if (config.method === "get") return citas.filter((cita) => !propias || cita.clienteId === clienteId);
      if (!propias) throw falloApi(config, 403, "Sin permiso");
      const nueva = {
        id: 15, tipo: "CITA", clienteId, clienteNombre, clienteCorreo,
        fechaCreacion: "2026-11-26T10:00:00", ...datos, mascota: "Firulais", servicio: "Consulta general", estado: "PENDIENTE",
      };
      citas.push(nueva);
      return nueva;
    }

    const id = Number(config.url.split("/")[3]);
    const cita = citas.find((item) => item.id === id && (!propias || item.clienteId === clienteId));
    if (!cita) throw falloApi(config, 404, "Solicitud no encontrada");
    if (config.method === "get") return cita;
    if (config.method === "delete") {
      if (rol !== "ADMIN") throw falloApi(config, 403, "Sin permiso");
      citas = citas.filter((item) => item.id !== id);
      return null;
    }
    if (propias) throw falloApi(config, 403, "Sin permiso");
    if (datos.estado === "CANCELADA" && falloCancelacion) throw falloCancelacion;
    if (datos.estado === "COMPLETADA" && cita.estado !== "CONFIRMADA") {
      throw falloApi(config, 409, `No se puede cambiar una cita de ${cita.estado} a COMPLETADA`);
    }
    const actualizada = { ...cita, ...datos };
    citas = citas.map((item) => item.id === id ? actualizada : item);
    return actualizada;
  });
});

afterEach(() => {
  cleanup();
  restaurarApi();
  window.history.replaceState(null, "", "/");
});

function agregarCita(estado = "PENDIENTE") {
  citas.push({
    id: 15, tipo: "CITA", clienteId: 101, clienteNombre: "Cuenta 101", clienteCorreo: "cuenta-101@ejemplo.cl",
    mascota: "Firulais", motivo: "Consulta general", fechaHora, estado,
  });
}

async function elegirOperacion(nombre, fecha) {
  fireEvent.click(await screen.findByRole("button", { name: nombre }));
  const dialogo = within(screen.getByRole("dialog"));
  if (fecha) fireEvent.change(dialogo.getByLabelText("Nueva fecha y hora"), { target: { value: fecha } });
  fireEvent.click(dialogo.getByRole("button", { name: "Confirmar cambio" }));
  return dialogo;
}

it("registra una cita con la API y el cliente solo puede consultar su propio folio", async () => {
  iniciarSesion(101);
  abrir("/servicios");
  fireEvent.click((await screen.findAllByRole("button", { name: "Reservar servicio" }))[0]);
  expect(await screen.findByRole("heading", { name: "Reservar cita veterinaria" })).toBeInTheDocument();
  fireEvent.change(await screen.findByLabelText("Mascota"), { target: { value: "10" } });
  fireEvent.change(screen.getByLabelText("Motivo"), { target: { value: "Control anual" } });
  fireEvent.click(await screen.findByRole("button", { name: "10:30" }));
  fireEvent.submit(screen.getByRole("button", { name: "Confirmar solicitud" }).closest("form"));

  expect(await screen.findByRole("heading", { name: "Solicitud registrada correctamente" })).toBeInTheDocument();
  expect(peticiones[0]).toEqual({
    metodo: "post", ruta: rutaCitas,
    datos: { mascotaId: 10, servicioId: 1, fechaHora: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T10:30:00$/), motivo: "Control anual" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Ver detalle" }));
  expect(await screen.findByText("Solicitud N° 15")).toBeInTheDocument();
  expect(screen.getByText("cuenta-101@ejemplo.cl")).toBeInTheDocument();
  expect(screen.getByText(/10:30/)).toBeInTheDocument();

  abrir("/historial-citas");
  fireEvent.click(await screen.findByRole("link", { name: "Ver comprobante" }));
  expect(await screen.findByText("Solicitud N° 15")).toBeInTheDocument();

  iniciarSesion(102);
  abrir("/historial-citas/15");
  expect(await screen.findByText(/No existe una solicitud/)).toBeInTheDocument();
  expect(screen.queryByText("Firulais")).not.toBeInTheDocument();

  abrir("/historial-citas");
  expect(await screen.findByText("No hay solicitudes de citas registradas.")).toBeInTheDocument();

  iniciarSesion(201, "ADMIN");
  abrir("/admin/solicitudes");
  const fila = (await screen.findByText("15")).closest("tr");
  expect(within(fila).getByText("Cuenta 101")).toBeInTheDocument();
  expect(within(fila).getByText("Consulta general")).toBeInTheDocument();
  fireEvent.click(within(fila).getByRole("button", { name: "Ver comprobante" }));
  expect(await screen.findByText("Solicitud N° 15")).toBeInTheDocument();
  expect(screen.getByText("Firulais")).toBeInTheDocument();
}, 15000);

it("permite a Recepcionista abrir, confirmar, reprogramar, completar y cancelar sin eliminar", async () => {
  iniciarSesion(201, "RECEPCIONISTA");
  agregarCita();
  abrir("/admin/solicitudes");
  const nav = within(await screen.findByRole("navigation"));
  expect(nav.getByRole("button", { name: "Solicitudes" })).toBeInTheDocument();
  expect(nav.queryByRole("button", { name: "Usuarios" })).not.toBeInTheDocument();

  fireEvent.click(await screen.findByRole("button", { name: "Ver comprobante" }));
  expect(await screen.findByText("Firulais")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Eliminar cita" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Marcar completada" })).not.toBeInTheDocument();

  await elegirOperacion("Aprobar cita");
  await screen.findByText("Cita actualizada. Estado: Confirmada.");
  await elegirOperacion("Postergar cita", "2099-12-10T11:45");
  expect(await screen.findByText("2099-12-10 11:45")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Postergar cita" })).not.toBeInTheDocument();
  expect(peticiones).toContainEqual({
    metodo: "patch", ruta: `${rutaCitas}/15/estado`,
    datos: { estado: "REPROGRAMADA", fechaHora: "2099-12-10T11:45" },
  });

  await elegirOperacion("Aprobar cita");
  await screen.findByText("Cita actualizada. Estado: Confirmada.");
  await elegirOperacion("Marcar completada");
  await screen.findByText("Cita actualizada. Estado: Completada.");
  expect(citas[0].estado).toBe("COMPLETADA");

  citas[0] = { ...citas[0], estado: "PENDIENTE" };
  abrir("/admin/solicitudes/15");
  await elegirOperacion("Cancelar cita");
  await screen.findByText("La cita fue cancelada correctamente. Su historial y comprobante se mantienen disponibles.");

  abrir("/admin/usuarios");
  expect(await screen.findByRole("heading", { name: "Acceso denegado" })).toBeInTheDocument();
});

it("muestra el 409 y refresca el folio si otro operador cambió la cita", async () => {
  iniciarSesion(201, "RECEPCIONISTA");
  agregarCita("CONFIRMADA");
  abrir("/admin/solicitudes/15");
  await screen.findByRole("button", { name: "Marcar completada" });
  citas[0] = { ...citas[0], estado: "CANCELADA" };

  const dialogo = await elegirOperacion("Marcar completada");
  expect(await dialogo.findByRole("alert")).toHaveTextContent("No se puede cambiar una cita de CANCELADA a COMPLETADA");
  expect(screen.getByText("Cancelada", { exact: true })).toBeInTheDocument();
  expect(citas[0].estado).toBe("CANCELADA");
  expect(peticiones.filter(({ metodo }) => metodo === "get")).toHaveLength(2);
});

it("permite cancelar a ADMIN mediante PATCH y conserva el folio", async () => {
  iniciarSesion(201, "ADMIN");
  agregarCita();
  abrir("/admin/solicitudes/15");
  await elegirOperacion("Cancelar cita");
  expect(await screen.findByText("La cita fue cancelada correctamente. Su historial y comprobante se mantienen disponibles.")).toBeInTheDocument();
  expect(peticiones).toContainEqual({ metodo: "patch", ruta: `${rutaCitas}/15/estado`, datos: { estado: "CANCELADA" } });
  expect(peticiones.some(({ metodo }) => metodo === "delete")).toBe(false);
  expect(citas).toHaveLength(1);

  abrir("/admin/solicitudes/15");
  expect(await screen.findByText("Cancelada", { exact: true })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Cancelar cita" })).not.toBeInTheDocument();
  iniciarSesion(101);
  abrir("/historial-citas/15");
  expect(await screen.findByText("Cancelada", { exact: true })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Imprimir comprobante" })).toBeInTheDocument();
});

it.each(["COMPLETADA", "CANCELADA"])("no muestra cancelación para el estado terminal %s", async (estado) => {
  iniciarSesion(201, "RECEPCIONISTA");
  agregarCita(estado);
  abrir("/admin/solicitudes/15");
  await screen.findByText(estado === "COMPLETADA" ? "Completada" : "Cancelada", { exact: true });
  expect(screen.queryByRole("button", { name: "Cancelar cita" })).not.toBeInTheDocument();
});

it("permite volver de la confirmación de cancelación sin hacer HTTP", async () => {
  iniciarSesion(201, "RECEPCIONISTA");
  agregarCita();
  abrir("/admin/solicitudes/15");
  fireEvent.click(await screen.findByRole("button", { name: "Cancelar cita" }));
  const dialogo = within(screen.getByRole("dialog"));
  expect(dialogo.getByText(/horario reservado/)).toBeInTheDocument();
  fireEvent.click(dialogo.getByRole("button", { name: "Volver" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(peticiones.some(({ metodo }) => metodo === "patch" || metodo === "delete")).toBe(false);
});

it("no muestra éxito ni cambia el estado ante un 409 al cancelar", async () => {
  iniciarSesion(201, "RECEPCIONISTA");
  agregarCita("CONFIRMADA");
  falloCancelacion = falloApi({ url: `${rutaCitas}/15/estado` }, 409, "La cita ya fue modificada");
  abrir("/admin/solicitudes/15");
  await elegirOperacion("Cancelar cita");
  expect(await screen.findByRole("alert")).toHaveTextContent("La cita ya fue modificada");
  expect(screen.queryByText(/La cita fue cancelada correctamente/)).not.toBeInTheDocument();
  expect(citas[0].estado).toBe("CONFIRMADA");
});

it("evita el doble envío al confirmar una cancelación", async () => {
  iniciarSesion(201, "RECEPCIONISTA");
  agregarCita("CONFIRMADA");
  abrir("/admin/solicitudes/15");
  fireEvent.click(await screen.findByRole("button", { name: "Cancelar cita" }));
  const confirmar = within(screen.getByRole("dialog")).getByRole("button", { name: "Confirmar cambio" });
  fireEvent.click(confirmar);
  fireEvent.click(confirmar);
  await screen.findByText("La cita fue cancelada correctamente. Su historial y comprobante se mantienen disponibles.");
  expect(peticiones.filter(({ metodo, datos }) => metodo === "patch" && datos?.estado === "CANCELADA")).toHaveLength(1);
});

it("consulta el estado después de un 503 sin repetir la cancelación", async () => {
  iniciarSesion(201, "RECEPCIONISTA");
  agregarCita("CONFIRMADA");
  falloCancelacion = falloApi({ url: `${rutaCitas}/15/estado` }, 503, "Servicio temporalmente indisponible");
  abrir("/admin/solicitudes/15");
  await elegirOperacion("Cancelar cita");
  citas[0] = { ...citas[0], estado: "CANCELADA" };
  fireEvent.click(await screen.findByRole("button", { name: "Volver" }));
  await waitFor(() => expect(screen.getByText("Cancelada", { exact: true })).toBeInTheDocument());
  expect(screen.queryByText(/La cita fue cancelada correctamente/)).not.toBeInTheDocument();
  falloCancelacion = null;
  expect(peticiones.filter(({ metodo, datos }) => metodo === "patch" && datos?.estado === "CANCELADA")).toHaveLength(1);
  expect(peticiones.filter(({ metodo }) => metodo === "get")).toHaveLength(2);
});

it("consulta el estado ante error de red sin actualizarlo optimistamente", async () => {
  iniciarSesion(201, "RECEPCIONISTA");
  agregarCita("CONFIRMADA");
  falloCancelacion = new Error("Network Error");
  abrir("/admin/solicitudes/15");
  await elegirOperacion("Cancelar cita");
  expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo realizar la operación");
  expect(screen.getByText("Confirmada", { exact: true })).toBeInTheDocument();
  expect(citas[0].estado).toBe("CONFIRMADA");
});

it("rechaza a CLIENTE en el panel y redirige al visitante sin sesión", async () => {
  abrir("/admin/solicitudes");
  expect(window.location.pathname).toBe("/iniciar-sesion");
  iniciarSesion(101);
  abrir("/admin/solicitudes/15");
  expect(await screen.findByRole("heading", { name: "Acceso denegado" })).toBeInTheDocument();
  expect(peticiones).toHaveLength(0);
});

it("sale de Solicitudes cuando el JWT expira", async () => {
  vi.useFakeTimers();
  try {
    guardarSesion({
      token: crearTokenPrueba(Math.floor(Date.now() / 1000) + 2),
      usuario: { id: 201, rol: "RECEPCIONISTA" },
    });
    await act(async () => abrir("/admin/solicitudes"));
    expect(window.location.pathname).toBe("/admin/solicitudes");
    act(() => vi.advanceTimersByTime(2000));
    expect(window.location.pathname).toBe("/iniciar-sesion");
    expect(obtenerSesion()).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

it("mantiene disponible /admin cuando la API de solicitudes devuelve 403", async () => {
  iniciarSesion(201, "ADMIN");
  restaurarApi();
  restaurarApi = simularApi((config) => {
    if (config.url === rutaCitas) throw falloApi(config, 403, "Sin permiso");
    if (config.url === "/v1/usuarios") return [];
    if (config.url === "/v1/productos") return [{ id: 1, nombre: "Alimento A", categoria: "Alimento", stock: 5 }];
  });

  abrir("/admin");
  expect(await screen.findByText("No se pudieron cargar las estadísticas de solicitudes.")).toHaveAttribute("role", "status");
  expect(screen.queryByText("Tu cuenta no tiene permiso para esta operación.")).not.toBeInTheDocument();
  const tarjetaCriticos = within(screen.getByText("Ítems críticos", { selector: "small" }).closest(".card"));
  expect(await tarjetaCriticos.findByText("1")).toBeInTheDocument();
  expect(obtenerSesion()?.usuario.rol).toBe("ADMIN");
});

it("muestra los totales de API en el resumen y en los módulos de administración", async () => {
  iniciarSesion(201, "ADMIN");
  agregarCita("REPROGRAMADA");
  productos = [
    { id: 1, nombre: "Alimento A", categoria: "Alimento", stock: 5 },
    { id: 2, nombre: "Alimento B", categoria: "Alimento", stock: 8 },
    { id: 3, nombre: "Alimento C", categoria: "Alimento", stock: 20 },
  ];
  reporte = {
    ...crearReporte(),
    solicitudes: { total: 1, pendientes: 0, confirmadas: 0, completadas: 0, canceladas: 0, reprogramadas: 1 },
    inventario: {
      ...crearReporte().inventario,
      productos: 3,
      unidadesEnStock: 33,
      productosCriticos: 2,
      categorias: 1,
    },
  };
  abrir("/admin");
  const tarjeta = (texto) => within(screen.getByText(texto, { selector: "small" }).closest(".card"));
  await waitFor(() => expect(tarjeta("Solicitudes").getByText("1")).toBeInTheDocument());
  expect(tarjeta("Fichas de clientes").getByText("0")).toBeInTheDocument();
  await waitFor(() => expect(tarjeta("Usuarios").getByText("2")).toBeInTheDocument());
  expect(tarjeta("Cuentas de clientes").getByText("1")).toBeInTheDocument();
  await waitFor(() => expect(tarjeta("Ítems críticos").getByText("2")).toBeInTheDocument());
  fireEvent.click(tarjeta("Ítems críticos").getByRole("button", { name: "Ver módulo" }));
  expect(within(await screen.findByRole("table")).getAllByRole("row")).toHaveLength(3);

  abrir("/admin/reporte");
  await waitFor(() => expect(tarjeta("Reprogramadas").getByText("1")).toBeInTheDocument());
  expect(screen.getByText("Cuenta 201")).toBeInTheDocument();
  expect(screen.getByText("cuenta-201@ejemplo.cl")).toBeInTheDocument();
  expect(screen.getByText("Administrador")).toBeInTheDocument();

  act(() => iniciarSesion(202, "ADMIN"));
  expect(await screen.findByText("Cuenta 202")).toBeInTheDocument();
  expect(screen.queryByText("Cuenta 201")).not.toBeInTheDocument();
});
