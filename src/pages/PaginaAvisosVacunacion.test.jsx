import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "../App";
import { falloApi, simularApi } from "../test/simularApi";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion } from "../utils/autenticacion";

const avisos = [
  { mascotaId: 10, nombreMascota: "Firulais", vacunaId: 1, nombreVacuna: "Rabia", fechaAdministracion: "2026-01-10", proximaDosis: "2026-12-08", diasRestantes: -1, estado: "VENCIDA" },
  { mascotaId: 11, nombreMascota: "Nala", vacunaId: 2, nombreVacuna: "Triple felina", fechaAdministracion: "2026-03-01", proximaDosis: "2026-12-09", diasRestantes: 0, estado: "VENCE_HOY" },
  { mascotaId: 12, nombreMascota: "Toby", vacunaId: 3, nombreVacuna: "Parvovirus", fechaAdministracion: "2026-06-01", proximaDosis: "2026-12-19", diasRestantes: 10, estado: "PROXIMA" },
  { mascotaId: 13, nombreMascota: "Mora", vacunaId: 4, nombreVacuna: "Séxtuple", fechaAdministracion: "2026-04-01", proximaDosis: "2027-05-01", diasRestantes: 143, estado: "PROGRAMADA" },
];
let restaurar;

function abrir(rol = "CLIENTE", responder = () => avisos, ruta) {
  localStorage.clear();
  if (rol) guardarSesion({ token: crearTokenPrueba(), usuario: { id: 101, rol } });
  restaurar = simularApi((config) => config.url === "/v1/vacunas/avisos" ? responder(config) : undefined);
  window.history.replaceState(null, "", ruta || (rol === "CLIENTE" ? "/avisos-vacunacion" : "/admin/avisos-vacunacion"));
  render(<App />);
}

afterEach(() => {
  restaurar?.();
  restaurar = null;
  cleanup();
  window.history.replaceState(null, "", "/");
  localStorage.clear();
});

describe("Avisos de vacunación", () => {
  it.each(["CLIENTE", "ADMIN", "RECEPCIONISTA"])("permite consulta a %s y muestra los cuatro estados en orden servidor", async (rol) => {
    abrir(rol);
    expect(await screen.findByRole("heading", { name: "Avisos de vacunación" })).toBeInTheDocument();
    const lista = await screen.findAllByRole("article");
    expect(lista.map((elemento) => within(elemento).getByRole("heading").textContent)).toEqual(["Firulais", "Nala", "Toby", "Mora"]);
    expect(within(lista[0]).getByText("Vencida")).toBeInTheDocument();
    expect(within(lista[1]).getByText("Vence hoy")).toBeInTheDocument();
    expect(within(lista[2]).getByText("Próxima")).toBeInTheDocument();
    expect(within(lista[3]).getByText("Programada")).toBeInTheDocument();
    expect(screen.getByText("08/12/2026")).toBeInTheDocument();
    expect(screen.getByText("09/12/2026")).toBeInTheDocument();
    expect(screen.getByText("-1")).toBeInTheDocument();
  });

  it("redirige al visitante sin sesión sin consultar avisos", async () => {
    const llamadas = [];
    abrir(null, (config) => { llamadas.push(config); return avisos; }, "/avisos-vacunacion");
    expect(await screen.findByRole("heading", { name: /Iniciar sesi/ })).toBeInTheDocument();
    expect(llamadas).toHaveLength(0);
  });

  it("resume cantidades, filtra y busca por mascota o vacuna para personal", async () => {
    abrir("RECEPCIONISTA");
    const resumen = await screen.findByRole("group", { name: "Resumen de avisos" });
    expect(within(resumen).getAllByText("1")).toHaveLength(4);
    fireEvent.change(screen.getByLabelText("Filtrar por estado"), { target: { value: "VENCE_HOY" } });
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByText("Triple felina")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Filtrar por estado"), { target: { value: "TODOS" } });
    fireEvent.change(screen.getByLabelText("Buscar mascota o vacuna"), { target: { value: "parvovirus" } });
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "Toby" })).toBeInTheDocument();
  });

  it("enlaza al historial del propietario y al paciente del personal", async () => {
    abrir("CLIENTE");
    const enlaceCliente = await screen.findByRole("link", { name: "Ver historial de Firulais" });
    expect(enlaceCliente).toHaveAttribute("href", "/mis-mascotas/10/historial");
    cleanup();
    restaurar();
    abrir("ADMIN");
    const enlacePersonal = await screen.findByRole("link", { name: "Ver paciente Firulais" });
    expect(enlacePersonal).toHaveAttribute("href", "/admin/historial-clinico?mascotaId=10");
  });

  it("muestra carga, vacío, error y reintento", async () => {
    let resolver;
    let llamadas = 0;
    abrir("CLIENTE", (config) => {
      llamadas += 1;
      if (llamadas === 1) return new Promise((resolve) => { resolver = resolve; });
      if (llamadas === 2) throw falloApi(config, 503, "Temporal");
      return [];
    });
    expect(await screen.findByText(/Cargando avisos/)).toBeInTheDocument();
    await waitFor(() => expect(resolver).toEqual(expect.any(Function)));
    resolver([]);
    expect(await screen.findByText("No hay avisos de vacunación disponibles.")).toBeInTheDocument();
    // Una segunda consulta se fuerza desmontando y montando la vista.
    cleanup();
    window.history.replaceState(null, "", "/avisos-vacunacion");
    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent("temporalmente indisponibles");
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("No hay avisos de vacunación disponibles.")).toBeInTheDocument();
    expect(llamadas).toBe(3);
  });

  it("no muestra respuestas tardías al cambiar de sesión mientras la petición sigue pendiente", async () => {
    let resolverAnterior;
    let llamadas = 0;
    abrir("CLIENTE", () => {
      llamadas += 1;
      if (llamadas === 1) return new Promise((resolve) => { resolverAnterior = resolve; });
      return [avisos[1]];
    });
    await screen.findByText(/Cargando avisos/);
    localStorage.clear();
    guardarSesion({ token: crearTokenPrueba(Math.floor(Date.now() / 1000) + 7200), usuario: { id: 202, rol: "CLIENTE" } });
    expect(await screen.findByRole("heading", { name: "Nala" })).toBeInTheDocument();
    resolverAnterior([avisos[0]]);
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Firulais" })).not.toBeInTheDocument());
    expect(localStorage.getItem("avisosVacunacion")).toBeNull();
    expect(sessionStorage.getItem("avisosVacunacion")).toBeNull();
  });

  it("presenta estados desconocidos sin asignarles una categoría conocida", async () => {
    abrir("CLIENTE", () => [{ ...avisos[0], estado: "NUEVO_ESTADO", diasRestantes: 3 }]);
    expect(await screen.findByText("Estado no reconocido: NUEVO_ESTADO")).toBeInTheDocument();
    expect(screen.getAllByText("Otros estados")).toHaveLength(2);
    expect(screen.getByLabelText("Filtrar por estado")).toContainHTML("Otros estados");
  });
});
