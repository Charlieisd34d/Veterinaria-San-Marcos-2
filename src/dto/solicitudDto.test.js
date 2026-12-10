import { describe, expect, it } from "vitest";
import { crearCambioCitaDto, crearCitaDto } from "./solicitudDto";

describe("DTO de solicitudes", () => {
  it("serializa el contrato nuevo sin campos de propietario o estado", () => {
    expect(crearCitaDto({
      mascotaId: "10",
      servicioId: "2",
      fechaHora: "2099-11-22T10:30",
      motivo: " Control anual ",
      clienteId: 10,
      estado: "CONFIRMADA",
    })).toEqual({
      mascotaId: 10,
      servicioId: 2,
      fechaHora: "2099-11-22T10:30",
      motivo: "Control anual",
    });
  });

  it("incluye la nueva fecha solo al reprogramar", () => {
    expect(crearCambioCitaDto("postergar", "2099-12-10T11:45")).toEqual({
      estado: "REPROGRAMADA",
      fechaHora: "2099-12-10T11:45",
    });
    expect(crearCambioCitaDto("aprobar")).toEqual({ estado: "CONFIRMADA" });
  });
});
