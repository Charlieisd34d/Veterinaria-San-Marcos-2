import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { simularApi } from "../test/simularApi";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion } from "../utils/autenticacion";

const mocks = vi.hoisted(() => ({
  listarMascotas: vi.fn(),
  listarCitasApi: vi.fn(),
  listarHistorialClinico: vi.fn(),
  listarVacunasMascota: vi.fn(),
  crearAtencionClinica: vi.fn(),
  actualizarAtencionClinica: vi.fn(),
  agregarMedicamentoClinico: vi.fn(),
  agregarVacunaClinica: vi.fn(),
  anularMedicamentoClinico: vi.fn(),
  anularVacunaClinica: vi.fn(),
  corregirMedicamentoClinico: vi.fn(),
  corregirVacunaClinica: vi.fn(),
}));

vi.mock("../services/mascotaService", () => ({ listarMascotas: mocks.listarMascotas }));
vi.mock("../services/solicitudesApi", () => ({ listarCitasApi: mocks.listarCitasApi }));
vi.mock("../services/historialClinicoService", () => ({
  listarHistorialClinico: mocks.listarHistorialClinico,
  listarVacunasMascota: mocks.listarVacunasMascota,
  crearAtencionClinica: mocks.crearAtencionClinica,
  actualizarAtencionClinica: mocks.actualizarAtencionClinica,
  agregarMedicamentoClinico: mocks.agregarMedicamentoClinico,
  agregarVacunaClinica: mocks.agregarVacunaClinica,
  anularMedicamentoClinico: mocks.anularMedicamentoClinico,
  anularVacunaClinica: mocks.anularVacunaClinica,
  corregirMedicamentoClinico: mocks.corregirMedicamentoClinico,
  corregirVacunaClinica: mocks.corregirVacunaClinica,
}));

const activa = { id: 10, nombre: "Firulais", especie: "PERRO", propietarioNombre: "Ana", propietarioId: 101, activo: true };
const inactiva = { id: 11, nombre: "Nala", especie: "GATO", propietarioNombre: "Bruno", propietarioId: 102, activo: false };
const atencion = { id: 7, mascotaId: 10, fechaAtencion: "2026-12-01T10:30:00", motivoConsulta: "Control", diagnostico: "Sano", version: 0, medicamentos: [], vacunas: [] };

let restaurarApi;
let resolverEscritura;

function preparar(rol = "ADMIN", mascotas = [activa, inactiva], citas = [], historial = [], ruta = "/admin/historial-clinico") {
  localStorage.clear();
  guardarSesion({ token: crearTokenPrueba(), usuario: { id: 201, nombre: "Personal", rol } });
  mocks.listarMascotas.mockResolvedValue(mascotas);
  mocks.listarCitasApi.mockResolvedValue(citas);
  mocks.listarHistorialClinico.mockResolvedValue(historial);
  mocks.listarVacunasMascota.mockResolvedValue([]);
  mocks.crearAtencionClinica.mockResolvedValue(atencion);
  mocks.actualizarAtencionClinica.mockResolvedValue(atencion);
  restaurarApi = simularApi();
  window.history.replaceState(null, "", ruta);
  render(<App />);
}

afterEach(() => {
  restaurarApi?.();
  restaurarApi = null;
  cleanup();
  vi.clearAllMocks();
  resolverEscritura = null;
  window.history.replaceState(null, "", "/");
});

describe("PaginaGestionClinica", () => {
  it("selecciona el paciente enlazado desde los avisos", async () => {
    preparar("ADMIN", [activa, inactiva], [], [], "/admin/historial-clinico?mascotaId=10");
    await waitFor(() => expect(mocks.listarHistorialClinico).toHaveBeenCalledWith(10, expect.any(String), expect.any(AbortSignal)));
    expect(screen.getByRole("option", { name: /Firulais/ })).toHaveAttribute("aria-selected", "true");
  });

  it.each(["ADMIN", "RECEPCIONISTA"])("permite el acceso al rol %s", async (rol) => {
    preparar(rol);
    expect(await screen.findByRole("heading", { name: "Gestión clínica" })).toBeInTheDocument();
    expect(await screen.findByRole("option", { name: /Firulais/ })).toBeInTheDocument();
  });

  it("deniega CLIENTE y no presenta el panel clínico", async () => {
    preparar("CLIENTE");
    expect(await screen.findByRole("heading", { name: "Acceso denegado" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Gestión clínica" })).not.toBeInTheDocument();
  });

  it("busca por mascota, propietario e identificador y deja inactivas en modo consulta", async () => {
    preparar();
    const buscar = await screen.findByLabelText(/Buscar por mascota/);
    fireEvent.change(buscar, { target: { value: "Bruno" } });
    expect(screen.getByRole("option", { name: /Nala/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("option", { name: /Nala/ }));
    expect(await screen.findByText(/Restricción de interfaz/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Registrar atención" })).not.toBeInTheDocument();
    expect(mocks.listarHistorialClinico).toHaveBeenCalledWith(11, expect.any(String), expect.any(AbortSignal));
  });

  it("solo ofrece solicitudes COMPLETADAS de la misma mascota y permite registrar sin cita", async () => {
    const citas = [
      { id: 44, mascotaId: 10, estado: "COMPLETADA", fechaHora: "2026-12-01T09:00:00", motivo: "Cita compatible" },
      { id: 45, mascotaId: 10, estado: "PENDIENTE", fechaHora: "2026-12-02T09:00:00", motivo: "No completada" },
      { id: 46, mascotaId: 99, estado: "COMPLETADA", fechaHora: "2026-12-03T09:00:00", motivo: "Otra mascota" },
    ];
    preparar("RECEPCIONISTA", [activa], citas);
    fireEvent.click(await screen.findByRole("option", { name: /Firulais/ }));
    const select = await screen.findByLabelText("Solicitud asociada");
    expect(within(select).getByRole("option", { name: /Cita compatible/ })).toBeInTheDocument();
    expect(within(select).queryByRole("option", { name: /No completada|Otra mascota/ })).not.toBeInTheDocument();
    fireEvent.change(select, { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Fecha de atención *"), { target: { value: "2026-12-01T10:30" } });
    fireEvent.change(screen.getByLabelText("Motivo de consulta *"), { target: { value: "Consulta directa" } });
    fireEvent.change(screen.getByLabelText("Diagnóstico *"), { target: { value: "Sin hallazgos" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar atención" }));
    expect(await screen.findByRole("heading", { name: "Atenciones (0)" })).toBeInTheDocument();
    expect(mocks.crearAtencionClinica).toHaveBeenCalledWith(10, expect.objectContaining({ motivoConsulta: "Consulta directa" }), expect.any(String));
    expect(mocks.crearAtencionClinica.mock.calls[0][1]).not.toHaveProperty("solicitudId");
  });

  it("conserva la versión 0 en actualización y bloquea el doble envío", async () => {
    preparar("ADMIN", [activa], [], [atencion]);
    mocks.actualizarAtencionClinica.mockImplementation(() => new Promise((resolve) => { resolverEscritura = resolve; }));
    fireEvent.click(await screen.findByRole("option", { name: /Firulais/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Editar" }));
    const motivos = await screen.findAllByLabelText("Motivo de consulta *");
    const motivo = motivos[motivos.length - 1];
    fireEvent.change(motivo, { target: { value: "Control actualizado" } });
    const guardar = screen.getByRole("button", { name: "Guardar cambios clínicos" });
    fireEvent.click(guardar);
    fireEvent.click(guardar);
    expect(mocks.actualizarAtencionClinica).toHaveBeenCalledWith(7, expect.objectContaining({ version: 0, motivoConsulta: "Control actualizado" }), expect.any(String));
    expect(mocks.actualizarAtencionClinica).toHaveBeenCalledTimes(1);
    resolverEscritura(atencion);
  });

  it.each([
    { tipo: "medicamento", dosis: "12 mg", corregir: mocks.corregirMedicamentoClinico },
    { tipo: "vacuna", dosis: "2 ml", corregir: mocks.corregirVacunaClinica },
  ])("conserva la dosis de $tipo al indicar el motivo y confirmar", async ({ tipo, dosis, corregir }) => {
    const linea = { id: 31, atencionId: 7, nombreHistorico: "Registro sintético", dosis: "1 ml", vigente: true, version: 0 };
    const medicamento = tipo === "medicamento";
    preparar("ADMIN", [activa], [], [{ ...atencion, medicamentos: medicamento ? [linea] : [] }]);
    if (!medicamento) {
      mocks.listarVacunasMascota.mockResolvedValue([{ ...linea, fechaAdministracion: "2026-12-01" }]);
    }
    corregir.mockResolvedValue(linea);

    fireEvent.click(await screen.findByRole("option", { name: /Firulais/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Administrar" }));
    const registro = within((await screen.findByText(linea.nombreHistorico)).closest("li"));
    fireEvent.click(registro.getByRole("button", { name: "Corregir" }));
    const campoDosis = registro.getByLabelText("Dosis");
    fireEvent.change(campoDosis, { target: { value: dosis } });
    fireEvent.change(registro.getByLabelText("Motivo de corrección *"), { target: { value: "Ajuste de dosis" } });
    fireEvent.click(registro.getByRole("checkbox"));
    expect(campoDosis).toHaveValue(dosis);

    fireEvent.click(registro.getByRole("button", { name: "Confirmar corrección" }));
    await waitFor(() => expect(corregir).toHaveBeenCalledWith(
      7, 31, expect.objectContaining({ version: 0, motivoAnulacion: "Ajuste de dosis", reemplazo: expect.objectContaining({ dosis }) }),
      expect.any(String),
    ));
  });

  it("informa conflicto 409 y solo recarga mediante acción explícita", async () => {
    preparar("ADMIN", [activa], [], [atencion]);
    mocks.actualizarAtencionClinica.mockRejectedValue({ response: { status: 409, data: { mensaje: "Versión desactualizada" } } });
    fireEvent.click(await screen.findByRole("option", { name: /Firulais/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Editar" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios clínicos" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Versión desactualizada");
    expect(screen.getByRole("button", { name: "Recargar datos actualizados" })).toBeInTheDocument();
    expect(mocks.actualizarAtencionClinica).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Recargar datos actualizados" }));
    await waitFor(() => expect(mocks.actualizarAtencionClinica).toHaveBeenCalledTimes(1));
  });

  it("descarta la recarga de una escritura cuando cambia el paciente", async () => {
    preparar("ADMIN", [activa, inactiva], [], [atencion]);
    mocks.listarHistorialClinico.mockImplementation((id) => Promise.resolve(String(id) === "10" ? [atencion] : []));
    mocks.actualizarAtencionClinica.mockImplementation(() => new Promise((resolve) => { resolverEscritura = resolve; }));
    fireEvent.click(await screen.findByRole("option", { name: /Firulais/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Editar" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios clínicos" }));
    fireEvent.click(screen.getByRole("option", { name: /Nala/ }));
    expect(await screen.findByRole("heading", { name: "Nala" })).toBeInTheDocument();
    resolverEscritura(atencion);
    await waitFor(() => expect(mocks.listarHistorialClinico).toHaveBeenCalledTimes(2));
    expect(screen.queryByText("Control")).not.toBeInTheDocument();
  });
});
