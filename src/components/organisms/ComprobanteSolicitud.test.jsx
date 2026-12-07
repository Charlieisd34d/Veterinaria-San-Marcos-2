import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../App";
import { simularApi } from "../../test/simularApi";
import { crearTokenPrueba } from "../../test/tokenPrueba";
import { guardarSesion } from "../../utils/autenticacion";

const cita = {
  id: 15, tipo: "CITA", clienteId: 101, clienteNombre: "Ana Anhuaman", clienteCorreo: "ana@example.com",
  mascota: "Firulais", mascotaId: 10, servicio: "Consulta canina", servicioId: 2, motivo: "Control anual",
  fechaHora: "2099-12-10T10:00:00", fechaHoraFin: "2099-12-10T10:30:00", fechaCreacion: "2099-12-01T09:00:00",
  precioHistorico: 25000, duracionReservadaMinutos: 30, estado: "PENDIENTE", origen: "NUEVA",
};

let restaurar;
beforeEach(() => { localStorage.clear(); guardarSesion({ token: crearTokenPrueba(), usuario: { id: 101, rol: "CLIENTE" } }); });
afterEach(() => { restaurar?.(); cleanup(); window.history.replaceState(null, "", "/"); });

function abrir(respuesta = cita) {
  restaurar = simularApi(async (config) => config.url === "/v1/solicitudes/15" ? respuesta : undefined);
  window.history.replaceState(null, "", "/historial-citas/15");
  render(<App />);
}

describe("comprobante recuperable de cita", () => {
  it("recupera directamente los datos persistidos y presenta estado pendiente", async () => {
    abrir();
    expect(await screen.findByText(/Solicitud .*15/)).toBeInTheDocument();
    expect(screen.getByText("Comprobante de solicitud de cita")).toBeInTheDocument();
    expect(screen.getAllByText("Veterinaria San Marcos").length).toBeGreaterThan(0);
    expect(screen.getByText("Ana Anhuaman")).toBeInTheDocument();
    expect(screen.getByText("Consulta canina")).toBeInTheDocument();
    expect(screen.getByText("Control anual")).toBeInTheDocument();
    expect(screen.getByText("$25.000")).toBeInTheDocument();
    expect(screen.getByText("Esta solicitud todavía requiere confirmación.")).toBeInTheDocument();
    expect(screen.getByText(/No constituye un comprobante de pago/)).toBeInTheDocument();
  });

  it("presenta datos ausentes sin inventarlos y diferencia precio cero", async () => {
    abrir({ ...cita, servicio: null, servicioId: null, precioHistorico: 0, duracionReservadaMinutos: null, fechaHoraFin: null, origen: "HISTORICA" });
    expect(await screen.findByText("Servicio no registrado")).toBeInTheDocument();
    expect(screen.getByText("$0")).toBeInTheDocument();
    expect(screen.getByText("Duración no registrada")).toBeInTheDocument();
    expect(screen.getByText("No registrada")).toBeInTheDocument();
  });

  it("imprime solo mediante la capacidad nativa del navegador", async () => {
    abrir();
    await screen.findByText(/Solicitud .*15/);
    const imprimir = vi.spyOn(window, "print").mockImplementation(() => {});
    fireEvent.click(screen.getByRole("button", { name: "Imprimir comprobante" }));
    expect(imprimir).toHaveBeenCalledTimes(1);
    imprimir.mockRestore();
  });

  it.each([
    [401, "Tu sesión expiró"],
    [403, "Tu cuenta no tiene permiso"],
    [404, "No existe una solicitud"],
  ])("presenta el error %s del detalle", async (status, mensaje) => {
    restaurar = simularApi(async (config) => {
      if (config.url === "/v1/solicitudes/15") throw Object.assign(new Error(mensaje), { response: { status, data: { mensaje } } });
      return undefined;
    });
    window.history.replaceState(null, "", "/historial-citas/15");
    render(<App />);
    expect(await screen.findByText(status === 403 ? /Tu cuenta no tiene permiso/ : status === 404 ? /No existe una solicitud/ : mensaje)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Imprimir comprobante" })).not.toBeInTheDocument();
  });
});
