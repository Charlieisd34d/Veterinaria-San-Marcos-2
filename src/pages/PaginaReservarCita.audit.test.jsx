import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { falloApi, simularApi } from "../test/simularApi";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion } from "../utils/autenticacion";

const mascota = { id: 1, propietarioId: 101, nombre: "Firulais", especie: "PERRO", sexo: "MACHO", activo: true };
const servicio = { id: 2, codigo: "CI002", nombre: "Consulta canina", categoria: "Consulta", especies: ["Perro"], duracionMinutos: 30, precio: 25000, activo: true, requiereCoordinacion: false };
const coordinacion = { ...servicio, id: 3, nombre: "Servicio coordinado", codigo: "CO001", requiereCoordinacion: true };
let restaurar;

beforeEach(() => { localStorage.clear(); guardarSesion({ token: crearTokenPrueba(), usuario: { id: 101, rol: "CLIENTE" } }); });
afterEach(() => { restaurar?.(); cleanup(); window.history.replaceState(null, "", "/"); });

function abrir({ mascotas = [mascota], servicios = [servicio], disponibilidad, crear } = {}) {
  const lista = servicios;
  restaurar = simularApi(async (config) => {
    if (config.url === "/v1/mascotas") return mascotas;
    if (config.url === "/v1/servicios") return lista;
    if (config.url.startsWith("/v1/servicios/") && !config.url.endsWith("disponibilidad")) return lista.find((item) => String(item.id) === config.url.split("/").pop());
    if (config.url.endsWith("/disponibilidad")) return typeof disponibilidad === "function" ? disponibilidad(config) : (disponibilidad || { servicioId: 2, fecha: config.params.fecha, zonaHoraria: "America/Santiago", duracionMinutos: 30, requiereCoordinacion: false, disponible: true, disponibilidadReal: true, horasInicio: ["10:00"] });
    if (config.url === "/v1/solicitudes" && config.method === "post") return crear ? crear(config) : { id: 8, mascota: "Firulais", servicio: "Consulta canina", motivo: "Control", estado: "PENDIENTE", fechaHora: "2099-12-10T10:00:00" };
  });
  window.history.replaceState(null, "", `/reservar-cita?servicioId=${lista[0]?.id || 2}`); render(<App />);
}

async function completarFormulario() {
  await screen.findByRole("heading", { name: "Reservar cita veterinaria" });
  fireEvent.change(await screen.findByLabelText("Mascota"), { target: { value: "1" } });
  fireEvent.change(screen.getByLabelText("Motivo"), { target: { value: "Control" } });
  fireEvent.click(await screen.findByRole("button", { name: "10:00" }));
}

describe("auditoría funcional de reserva", () => {
  it("informa cliente sin mascotas y conserva el acceso a Mis mascotas", async () => {
    abrir({ mascotas: [] });
    expect(await screen.findByText(/No tienes mascotas activas/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Ir a Mis mascotas" }).length).toBeGreaterThan(0);
  });

  it("impide disponibilidad para incompatibilidad de especie y sexo", async () => {
    let consultas = 0;
    abrir({ mascotas: [{ ...mascota, especie: "GATO", sexo: "HEMBRA" }], disponibilidad: () => { consultas += 1; return undefined; } });
    await screen.findByRole("heading", { name: "Reservar cita veterinaria" });
    fireEvent.change(await screen.findByLabelText("Mascota"), { target: { value: "1" } });
    expect(await screen.findByText(/especie de tu mascota no es compatible/)).toBeInTheDocument();
    expect(screen.queryByText(/sexo de tu mascota/)).not.toBeInTheDocument();
    expect(consultas).toBe(0);

    cleanup(); restaurar(); abrir({ mascotas: [{ ...mascota, sexo: "HEMBRA" }], disponibilidad: () => { consultas += 1; return undefined; } });
    fireEvent.change(await screen.findByLabelText("Mascota"), { target: { value: "1" } });
    expect(await screen.findByText(/sexo de tu mascota no es compatible/)).toBeInTheDocument();
    expect(consultas).toBe(0);
  });

  it("no consulta disponibilidad ni permite POST para coordinación", async () => {
    let consultas = 0; let posts = 0;
    abrir({ servicios: [coordinacion], disponibilidad: () => { consultas += 1; }, crear: () => { posts += 1; } });
    await screen.findByText(/requiere coordinación previa/);
    expect(screen.getByRole("button", { name: "Contactar recepción" })).toBeInTheDocument();
    expect(consultas).toBe(0); expect(posts).toBe(0);
  });

  it("rechaza disponibilidad vacía o no real", async () => {
    abrir({ disponibilidad: (config) => ({ servicioId: 2, fecha: config.params.fecha, disponibilidadReal: true, horasInicio: [] }) });
    fireEvent.change(await screen.findByLabelText("Mascota"), { target: { value: "1" } });
    expect(await screen.findByText(/No hay horarios disponibles/)).toBeInTheDocument();
    cleanup(); restaurar(); abrir({ disponibilidad: (config) => ({ servicioId: 2, fecha: config.params.fecha, disponibilidadReal: false, horasInicio: ["10:00"] }) });
    fireEvent.change(await screen.findByLabelText("Mascota"), { target: { value: "1" } });
    expect(await screen.findByText(/No se pudo verificar la disponibilidad real/)).toBeInTheDocument();
  });

  it("invalida horario al cambiar fecha y descarta una respuesta inconsistente", async () => {
    let consultas = 0;
    abrir({ disponibilidad: (config) => { consultas += 1; return { servicioId: 2, fecha: config.params.fecha, disponibilidadReal: true, horasInicio: [consultas === 1 ? "10:00" : "11:00"] }; } });
    await completarFormulario();
    fireEvent.change(screen.getByLabelText("Fecha"), { target: { value: "2099-12-11" } });
    expect(await screen.findByRole("button", { name: "11:00" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "10:00" })).not.toBeInTheDocument();
  });

  it("invalida horario al cambiar de servicio", async () => {
    const segundoServicio = { ...servicio, id: 4, codigo: "CI004", nombre: "Consulta felina", especies: ["Perro"], precio: 30000 };
    abrir({ servicios: [servicio, segundoServicio], disponibilidad: (config) => ({ servicioId: Number(config.url.split("/")[3]), fecha: config.params.fecha, disponibilidadReal: true, horasInicio: [config.url.split("/")[3] === "4" ? "12:00" : "10:00"] }) });
    await completarFormulario();
    fireEvent.change(screen.getByLabelText("Servicio"), { target: { value: "4" } });
    expect(await screen.findByRole("button", { name: "12:00" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "10:00" })).not.toBeInTheDocument();
  });

  it("invalida horario y reevalúa la reserva al cambiar de mascota", async () => {
    const segundaMascota = { ...mascota, id: 9, nombre: "Nala" };
    let payload;
    abrir({ mascotas: [mascota, segundaMascota], disponibilidad: (config) => ({ servicioId: 2, fecha: config.params.fecha, disponibilidadReal: true, horasInicio: ["10:00"] }), crear: (config) => { payload = config.data; return { id: 12, estado: "PENDIENTE" }; } });
    await screen.findByRole("heading", { name: "Reservar cita veterinaria" });
    const selector = await screen.findByLabelText("Mascota");
    fireEvent.change(selector, { target: { value: "1" } });
    const horarioInicial = await screen.findByRole("button", { name: "10:00" });
    fireEvent.click(horarioInicial);
    fireEvent.change(selector, { target: { value: "9" } });
    const horarioDisponible = await screen.findByRole("button", { name: "10:00" });
    expect(horarioDisponible).toHaveAttribute("aria-pressed", "false");
    fireEvent.change(screen.getByLabelText("Motivo"), { target: { value: "Control" } });
    fireEvent.click(horarioDisponible);
    fireEvent.click(screen.getByRole("button", { name: "Confirmar solicitud" }));
    await screen.findByText("Solicitud registrada correctamente");
    expect(JSON.parse(payload)).toMatchObject({ mascotaId: 9, servicioId: 2, fechaHora: expect.stringMatching(/T10:00:00$/), motivo: "Control" });
  });

  it("ignora una respuesta obsoleta de disponibilidad", async () => {
    const respuestas = [];
    abrir({ disponibilidad: (config) => new Promise((resolve) => respuestas.push({ config, resolve })) });
    await screen.findByRole("heading", { name: "Reservar cita veterinaria" });
    fireEvent.change(await screen.findByLabelText("Mascota"), { target: { value: "1" } });
    await waitFor(() => expect(respuestas.length).toBeGreaterThan(0));
    const primera = respuestas[respuestas.length - 1];
    fireEvent.change(screen.getByLabelText("Fecha"), { target: { value: "2099-12-11" } });
    await waitFor(() => expect(respuestas.length).toBeGreaterThan(1));
    const segunda = respuestas[respuestas.length - 1];
    segunda.resolve({ servicioId: 2, fecha: "2099-12-11", disponibilidadReal: true, horasInicio: ["11:00"] });
    expect(await screen.findByRole("button", { name: "11:00" })).toBeInTheDocument();
    primera.resolve({ servicioId: 2, fecha: "2099-12-10", disponibilidadReal: true, horasInicio: ["10:00"] });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByRole("button", { name: "10:00" })).not.toBeInTheDocument();
  });

  it("impide doble envío mientras el POST está pendiente", async () => {
    let posts = 0; let resolver;
    abrir({ crear: () => { posts += 1; return new Promise((resolve) => { resolver = resolve; }); } });
    await completarFormulario();
    const confirmar = screen.getByRole("button", { name: "Confirmar solicitud" });
    fireEvent.click(confirmar); fireEvent.click(confirmar); await waitFor(() => expect(posts).toBe(1));
    expect(screen.getByRole("button", { name: /Registrando/ })).toBeDisabled();
    resolver({ id: 1, estado: "PENDIENTE" });
    await waitFor(() => expect(screen.getByText("Solicitud registrada correctamente")).toBeInTheDocument());
  });

  it("ante 409 de ocupación actualiza horarios y conserva los datos", async () => {
    let consultas = 0; let posts = 0;
    abrir({ disponibilidad: (config) => ({ servicioId: 2, fecha: config.params.fecha, disponibilidadReal: true, horasInicio: [consultas++ === 0 ? "10:00" : "11:00"] }), crear: (config) => { posts += 1; throw falloApi(config, 409, "El horario seleccionado ya no está disponible"); } });
    await completarFormulario();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar solicitud" }));
    expect(await screen.findByText(/horario ya no está disponible/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "11:00" })).toBeInTheDocument(), { timeout: 3000 });
    expect(screen.queryByRole("button", { name: "10:00" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Motivo")).toHaveValue("Control");
    expect(posts).toBe(1);
  });

  it("ante 409 de incompatibilidad muestra el mensaje sin tratarlo como ocupación", async () => {
    let posts = 0;
    abrir({ crear: (config) => { posts += 1; throw falloApi(config, 409, "La mascota no es compatible con el servicio"); } });
    await completarFormulario();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar solicitud" }));
    expect(await screen.findByText("La mascota no es compatible con el servicio")).toBeInTheDocument();
    expect(posts).toBe(1);
    expect(screen.getByLabelText("Motivo")).toHaveValue("Control");
  });

  it("ante 503 conserva los datos y permite recuperación manual", async () => {
    let posts = 0;
    abrir({ crear: (config) => { posts += 1; throw falloApi(config, 503, "Temporal"); } });
    await completarFormulario();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar solicitud" }));
    expect(await screen.findByText(/temporalmente indisponible/)).toBeInTheDocument();
    expect(screen.getByLabelText("Motivo")).toHaveValue("Control");
    expect(posts).toBe(1);
  });

  it("ante error de red informa resultado incierto sin borrar datos", async () => {
    let posts = 0;
    abrir({ crear: () => { posts += 1; throw new Error("timeout"); } });
    await completarFormulario();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar solicitud" }));
    expect(await screen.findByText(/Revisa tu historial/)).toBeInTheDocument();
    expect(screen.getByLabelText("Motivo")).toHaveValue("Control");
    expect(posts).toBe(1);
  });

  it.each(["ADMIN", "RECEPCIONISTA"])("deniega la ruta al rol %s", async (rol) => {
    localStorage.clear(); guardarSesion({ token: crearTokenPrueba(), usuario: { id: 9, rol } });
    abrir({ mascotas: [], servicios: [] });
    expect(await screen.findByRole("heading", { name: "Acceso denegado" })).toBeInTheDocument();
  });
});
