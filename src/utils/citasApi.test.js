import { describe, expect, it } from "vitest";
import { presentarCita } from "./citasApi";

describe("presentarCita", () => {
  it("conserva servicio, motivo, precio cero, duración, término y estado históricos", () => {
    const cita = presentarCita({
      clienteNombre: "Cliente",
      clienteCorreo: "cliente@example.com",
      servicio: "Consulta canina",
      motivo: "Control",
      precioHistorico: 0,
      duracionReservadaMinutos: 30,
      fechaHoraFin: "2026-12-10T10:30:00",
      fechaHora: "2026-12-10T10:00:00",
      fechaCreacion: "2026-12-01T12:00:00",
      estado: "PENDIENTE",
    });

    expect(cita.servicio).toBe("Consulta canina");
    expect(cita.motivo).toBe("Control");
    expect(cita.precioHistorico).toBe(0);
    expect(cita.duracionReservadaMinutos).toBe(30);
    expect(cita.fechaHoraFin).toBe("2026-12-10T10:30:00");
    expect(cita.estado).toBe("Pendiente");
  });

  it("identifica citas históricas sin servicio y no inventa precio ausente", () => {
    const cita = presentarCita({ motivo: "Pedido histórico", precioHistorico: null, estado: "CONFIRMADA" });

    expect(cita.servicio).toBe("Servicio no registrado");
    expect(cita.motivo).toBe("Pedido histórico");
    expect(cita).not.toHaveProperty("precio", 0);
    expect(cita.precioHistorico).toBeNull();
  });
});
