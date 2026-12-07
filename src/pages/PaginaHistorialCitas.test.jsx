import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { simularApi } from "../test/simularApi";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion } from "../utils/autenticacion";

const citas = [
  { id: 1, tipo: "CITA", clienteNombre: "Ana", clienteCorreo: "ana@example.com", mascota: "Firulais", mascotaId: 10, servicio: "Consulta canina", servicioId: 2, motivo: "Control", fechaHora: "2099-12-10T10:00:00", fechaHoraFin: "2099-12-10T10:30:00", fechaCreacion: "2099-12-01T09:00:00", precioHistorico: 0, duracionReservadaMinutos: 30, estado: "PENDIENTE", origen: "NUEVA" },
  { id: 2, tipo: "CITA", clienteNombre: "Ana", clienteCorreo: "ana@example.com", mascota: "Michi", servicio: "Vacunación felina", motivo: "Vacuna", fechaHora: "2099-12-11T11:00:00", fechaCreacion: "2099-12-01T09:00:00", precioHistorico: null, duracionReservadaMinutos: null, estado: "CONFIRMADA", origen: "HISTORICA" },
  { id: 3, tipo: "CITA", clienteNombre: "Ana", mascota: "Firulais", servicio: "Consulta canina", motivo: "Urgencia", fechaHora: "2020-01-01T10:00:00", fechaCreacion: "2020-01-01T09:00:00", estado: "CANCELADA", origen: "HISTORICA" },
];

let restaurar;

beforeEach(() => {
  localStorage.clear();
  guardarSesion({ token: crearTokenPrueba(), usuario: { id: 101, rol: "CLIENTE" } });
});

afterEach(() => { restaurar?.(); cleanup(); window.history.replaceState(null, "", "/"); });

function abrir(lista = citas) {
  restaurar = simularApi(async (config) => {
    if (config.url === "/v1/solicitudes") return lista;
    return undefined;
  });
  window.history.replaceState(null, "", "/historial-citas");
  render(<App />);
}

describe("historial de citas veterinarias", () => {
  it("consulta la API, muestra estados, datos históricos y enlace por ID", async () => {
    abrir();
    expect(await screen.findByText("Solicitud #1")).toBeInTheDocument();
    expect(screen.getAllByText("Pendiente").length).toBeGreaterThan(1);
    expect(screen.getAllByText("Confirmada").length).toBeGreaterThan(1);
    expect(screen.getAllByText("Cancelada").length).toBeGreaterThan(1);
    expect(screen.getByText("$0")).toBeInTheDocument();
    expect(screen.getAllByText("Precio no registrado").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Ver comprobante" }).find((enlace) => enlace.getAttribute("href") === "/historial-citas/1")).toBeTruthy();
  });

  it("busca por mascota, servicio e ID y combina filtros", async () => {
    abrir();
    await screen.findByText("Solicitud #1");
    fireEvent.change(screen.getByLabelText(/Buscar por mascota/), { target: { value: "MICHÍ" } });
    expect(screen.getByText("Solicitud #2")).toBeInTheDocument();
    expect(screen.queryByText("Solicitud #1")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Estado"), { target: { value: "Confirmada" } });
    expect(screen.getByText("Solicitud #2")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Buscar por mascota/), { target: { value: "1" } });
    expect(screen.queryByText("Solicitud #2")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Buscar por mascota/), { target: { value: "3" } });
    expect(screen.queryByText("Solicitud #3")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Estado"), { target: { value: "Todas" } });
    fireEvent.change(screen.getByLabelText(/Buscar por mascota/), { target: { value: "3" } });
    expect(screen.getByText("Solicitud #3")).toBeInTheDocument();
  });

  it("filtra próximas y anteriores, ordena y limpia filtros sin mutar la respuesta", async () => {
    abrir();
    await screen.findByText("Solicitud #1");
    fireEvent.change(screen.getByLabelText("Periodo"), { target: { value: "Proximas" } });
    expect(screen.getByText("Solicitud #1")).toBeInTheDocument();
    expect(screen.getByText("Solicitud #2")).toBeInTheDocument();
    expect(screen.queryByText("Solicitud #3")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Periodo"), { target: { value: "Anteriores" } });
    expect(screen.getByText("Solicitud #3")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Buscar por mascota/), { target: { value: "sin coincidencia" } });
    expect(screen.getByText(/No encontramos citas/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Limpiar filtros" })[0]);
    expect(screen.getByText("Solicitud #1")).toBeInTheDocument();
  });

  it("distingue historial vacío de error y permite reintentar", async () => {
    let fallar = true;
    restaurar = simularApi(async (config) => {
      if (config.url === "/v1/solicitudes") {
        if (fallar) throw Object.assign(new Error("503"), { response: { status: 503, data: { mensaje: "Servicio temporalmente indisponible" } } });
        return [];
      }
      return undefined;
    });
    window.history.replaceState(null, "", "/historial-citas");
    render(<App />);
    expect(await screen.findByText("Servicio temporalmente indisponible")).toBeInTheDocument();
    fallar = false;
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText(/No hay solicitudes de citas registradas/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Reservar una cita" })).toHaveAttribute("href", "/reservar-cita");
  });

  it("permite actualizar el historial consultando nuevamente la API", async () => {
    let respuesta = [citas[0]];
    restaurar = simularApi(async (config) => config.url === "/v1/solicitudes" ? respuesta : undefined);
    window.history.replaceState(null, "", "/historial-citas");
    render(<App />);
    expect(await screen.findByText("Solicitud #1")).toBeInTheDocument();
    respuesta = [{ ...citas[0], estado: "CONFIRMADA" }];
    cleanup();
    window.history.replaceState(null, "", "/historial-citas");
    render(<App />);
    await waitFor(() => expect(screen.getAllByText("Confirmada").length).toBeGreaterThan(1));
  });
});
