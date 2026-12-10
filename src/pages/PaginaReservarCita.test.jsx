import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { simularApi } from "../test/simularApi";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion } from "../utils/autenticacion";

const servicio = { id: 2, codigo: "CI002", nombre: "Consulta canina", categoria: "Consulta", especies: ["Perro"], duracionMinutos: 30, precio: 25000, observaciones: "Control general", activo: true, requiereCoordinacion: false };
const mascota = { id: 1, propietarioId: 101, nombre: "Firulais", especie: "PERRO", sexo: "MACHO", raza: "Mestizo", activo: true };
let restaurar;

beforeEach(() => {
  localStorage.clear();
  guardarSesion({ token: crearTokenPrueba(), usuario: { id: 101, nombre: "Ana", rol: "CLIENTE" } });
});

afterEach(() => { restaurar?.(); cleanup(); window.history.replaceState(null, "", "/"); });

function abrir(ruta = "/reservar-cita?servicioId=2", responder = () => undefined) {
  restaurar = simularApi(responder);
  window.history.replaceState(null, "", ruta);
  render(<App />);
}

describe("reserva de cita", () => {
  it("carga los datos protegidos y envía el payload nuevo", async () => {
    const peticiones = [];
    abrir(undefined, (config) => {
      if (config.url === "/v1/mascotas") return [mascota];
      if (config.url === "/v1/servicios") return [servicio];
      if (config.url === "/v1/servicios/2") return servicio;
      if (config.url === "/v1/servicios/2/disponibilidad") return { servicioId: 2, fecha: config.params.fecha, zonaHoraria: "America/Santiago", duracionMinutos: 30, requiereCoordinacion: false, disponible: true, disponibilidadReal: true, horasInicio: ["10:00"] };
      if (config.url === "/v1/solicitudes" && config.method === "post") { peticiones.push(JSON.parse(config.data)); return { id: 9, mascota: "Firulais", servicio: "Consulta canina", estado: "PENDIENTE" }; }
    });
    expect(await screen.findByRole("heading", { name: "Reservar cita veterinaria" })).toBeInTheDocument();
    fireEvent.change(await screen.findByLabelText("Mascota"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("Motivo"), { target: { value: "Control" } });
    fireEvent.click(await screen.findByRole("button", { name: "10:00" }));
    fireEvent.submit(screen.getByRole("button", { name: "Confirmar solicitud" }).closest("form"));
    expect(await screen.findByText("Solicitud registrada correctamente")).toBeInTheDocument();
    expect(peticiones).toEqual([{ mascotaId: 1, servicioId: 2, fechaHora: expect.stringMatching(/T10:00:00$/), motivo: "Control" }]);
  });

  it("redirige al visitante a iniciar sesión", async () => {
    localStorage.clear();
    abrir();
    expect(await screen.findByRole("heading", { name: "Iniciar sesión" })).toBeInTheDocument();
  });
});
