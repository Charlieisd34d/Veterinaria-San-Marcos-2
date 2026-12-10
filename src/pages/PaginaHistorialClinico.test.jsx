import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { falloApi, simularApi } from "../test/simularApi";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion } from "../utils/autenticacion";

const mascota = { id: 10, propietarioId: 101, nombre: "Firulais", especie: "PERRO", activo: true };
const atencion = {
  id: 7,
  mascotaId: 10,
  mascotaNombre: "Firulais",
  fechaAtencion: "2026-12-01T10:30:00",
  motivoConsulta: "Control anual",
  medicamentos: [{ id: 11, nombreHistorico: "Amoxicilina", principioActivo: "Amoxicilina", dosis: "10 mg", frecuencia: "Cada 12 horas", viaAdministracion: "Oral", duracion: "7 días", indicaciones: "Con alimento", vigente: true }],
  vacunas: [],
};
const vacuna = {
  id: 12,
  atencionId: 7,
  nombreHistorico: "Vacuna triple felina",
  codigoHistorico: "VF-01",
  fechaAdministracion: "2026-11-20",
  proximaDosis: "2027-11-20",
  vencimientoProducto: "2028-01-31",
  lote: "LOT-9",
  dosis: "1 ml",
  observaciones: "Aplicada sin reacciones",
  vigente: true,
};

let restaurarApi;

beforeEach(() => {
  localStorage.clear();
  guardarSesion({ token: crearTokenPrueba(), usuario: { id: 101, nombre: "Ana", rol: "CLIENTE" } });
});

afterEach(() => {
  restaurarApi?.();
  restaurarApi = null;
  cleanup();
  window.history.replaceState(null, "", "/");
});

function abrir(ruta = "/mis-mascotas/10/historial", responder) {
  restaurarApi = simularApi(responder);
  window.history.replaceState(null, "", ruta);
  render(<App />);
}

function responderHistorial({ historial = [atencion], vacunas = [vacuna], mascotaActual = mascota } = {}) {
  return ({ url, method }) => {
    if (url === "/v1/mascotas/10" && method === "get") return mascotaActual;
    if (url === "/v1/mascotas/10/historial") return historial;
    if (url === "/v1/mascotas/10/vacunas") return vacunas;
    if (url === "/v1/atenciones/7") return { ...atencion, diagnostico: "Sin hallazgos", tratamiento: "Continuar cuidados", observaciones: "Controlar apetito", proximoControl: "2027-01-10" };
  };
}

describe("PaginaHistorialClinico", () => {
  it("consulta los endpoints correctos y muestra atenciones, medicamentos y vacunas", async () => {
    const peticiones = [];
    abrir(undefined, (config) => {
      peticiones.push({ url: config.url, method: config.method });
      return responderHistorial()(config);
    });

    expect(await screen.findByRole("heading", { name: "Historial clínico" })).toBeInTheDocument();
    expect(await screen.findByText(/Firulais · Mascota activa/)).toBeInTheDocument();
    expect(await screen.findByText("Control anual")).toBeInTheDocument();
    expect(await screen.findAllByText("Amoxicilina")).toHaveLength(2);
    expect(await screen.findByText("Vacuna triple felina")).toBeInTheDocument();
    expect(await screen.findByText("2027-11-20")).toBeInTheDocument();
    expect(await screen.findByText("2028-01-31")).toBeInTheDocument();
    expect(peticiones.map(({ url }) => url)).toEqual(expect.arrayContaining([
      "/v1/mascotas/10",
      "/v1/mascotas/10/historial",
      "/v1/mascotas/10/vacunas",
    ]));
    expect(peticiones.every(({ method }) => method === "get")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Ver detalle clínico" }));
    expect(await screen.findByText("Sin hallazgos")).toBeInTheDocument();
    expect(screen.getByText("2027-01-10")).toBeInTheDocument();
    expect(peticiones).toContainEqual({ url: "/v1/atenciones/7", method: "get" });
  });

  it("rechaza un detalle que no corresponde a la atenciÃ³n o mascota solicitada", async () => {
    abrir(undefined, (config) => {
      if (config.url === "/v1/atenciones/7") return { ...atencion, id: 99, mascotaId: 999 };
      return responderHistorial()(config);
    });

    fireEvent.click(await screen.findByRole("button", { name: /Ver detalle/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("no corresponde");
    expect(screen.queryByText("Sin hallazgos")).not.toBeInTheDocument();
  });

  it.each(["ADMIN", "RECEPCIONISTA"])("restringe el historial al rol CLIENTE: %s", async (rol) => {
    localStorage.clear();
    guardarSesion({ token: crearTokenPrueba(), usuario: { id: 201, rol } });
    abrir(undefined, () => undefined);
    expect(await screen.findByRole("heading", { name: "Acceso denegado" })).toBeInTheDocument();
  });

  it("navega desde Mis mascotas al historial y no crea una fuente local clínica", async () => {
    abrir("/mis-mascotas", ({ url }) => {
      if (url === "/v1/mascotas") return [mascota];
      if (url === "/v1/mascotas/especies") return [];
    });
    expect(await screen.findByRole("heading", { name: "Mis mascotas" })).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Ver historial clínico" }));
    expect(await screen.findByRole("heading", { name: "Historial clínico" })).toBeInTheDocument();
    expect(localStorage.getItem("historialClinico")).toBeNull();
    expect(localStorage.getItem("vacunas")).toBeNull();
  });

  it("descarta respuestas de una mascota anterior al cambiar el parámetro de ruta", async () => {
    const pendientes = [];
    abrir(undefined, ({ url }) => {
      if (url.includes("/10") || url.includes("/11")) {
        return new Promise((resolve) => pendientes.push({ url, resolve }));
      }
    });

    await waitFor(() => expect(pendientes.filter(({ url }) => url.includes("/10")).length).toBe(3));
    window.history.pushState(null, "", "/mis-mascotas/11/historial");
    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() => expect(pendientes.filter(({ url }) => url.includes("/11")).length).toBe(3));

    pendientes.filter(({ url }) => url === "/v1/mascotas/10").forEach(({ resolve }) => resolve(mascota));
    pendientes.filter(({ url }) => url.endsWith("/10/historial") || url.endsWith("/10/vacunas")).forEach(({ resolve }) => resolve([]));
    pendientes.filter(({ url }) => url === "/v1/mascotas/11").forEach(({ resolve }) => resolve({ ...mascota, id: 11, nombre: "Nala" }));
    pendientes.filter(({ url }) => url.endsWith("/11/historial") || url.endsWith("/11/vacunas")).forEach(({ resolve }) => resolve([]));

    expect(await screen.findByText(/Nala · Mascota activa/)).toBeInTheDocument();
    expect(screen.queryByText("Control anual")).not.toBeInTheDocument();
  });

  it("muestra mascota inactiva y conserva registros anulados diferenciados", async () => {
    const historial = [{ ...atencion, medicamentos: [{ ...atencion.medicamentos[0], vigente: false }] }];
    const vacunas = [{ ...vacuna, vigente: false }];
    abrir(undefined, responderHistorial({ historial, vacunas, mascotaActual: { ...mascota, activo: false } }));
    expect(await screen.findByText(/Firulais · Mascota inactiva/)).toBeInTheDocument();
    expect(await screen.findAllByText("Anulado")).toHaveLength(2);
    expect(screen.queryByText("Vigente")).not.toBeInTheDocument();
  });

  it("muestra estados vacíos y permite reintentar tras un error de conexión", async () => {
    let intentos = 0;
    abrir(undefined, ({ url }) => {
      if (url === "/v1/mascotas/10" || url.endsWith("/historial") || url.endsWith("/vacunas")) {
        if (intentos++ === 0) throw new Error("Network Error");
        if (url === "/v1/mascotas/10") return mascota;
        return [];
      }
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo cargar el historial clínico");
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("No hay atenciones clínicas registradas.")).toBeInTheDocument();
    expect(screen.getByText("No hay medicamentos registrados.")).toBeInTheDocument();
    expect(screen.getByText("No hay vacunas registradas.")).toBeInTheDocument();
  });

  it("no expone detalles cuando la mascota no pertenece al cliente", async () => {
    abrir(undefined, ({ url }) => {
      if (url === "/v1/mascotas/10") throw falloApi({ url }, 404, "Mascota no encontrada");
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("no existe o no está disponible");
    await waitFor(() => expect(screen.queryByText("Control anual")).not.toBeInTheDocument());
  });
});
