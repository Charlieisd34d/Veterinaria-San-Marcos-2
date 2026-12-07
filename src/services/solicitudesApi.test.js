import { afterEach, beforeEach, describe, expect, it } from "vitest";
import api from "./api";
import { crearCitaApi } from "./solicitudesApi";

describe("API de solicitudes", () => {
  let adapterOriginal;
  let peticion;

  beforeEach(() => {
    adapterOriginal = api.defaults.adapter;
    api.defaults.adapter = async (config) => {
      peticion = config;
      return { config, data: { id: 15 }, status: 201, headers: {} };
    };
  });

  afterEach(() => {
    api.defaults.adapter = adapterOriginal;
  });

  it("adapta los datos de cita al contrato antes de enviarlos", async () => {
    await crearCitaApi({
      mascota: " Firulais ",
      fechaHora: "2099-11-22T10:30",
      motivo: " Control anual ",
      clienteId: 101,
      estado: "CONFIRMADA",
    }, "token");

    expect(peticion.url).toBe("/v1/solicitudes");
    expect(JSON.parse(peticion.data)).toEqual({
      mascota: "Firulais",
      fechaHora: "2099-11-22T10:30",
      motivo: "Control anual",
    });
  });
});
