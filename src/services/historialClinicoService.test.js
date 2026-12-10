import { afterEach, beforeEach, describe, expect, it } from "vitest";
import api from "./api";
import {
  listarHistorialClinico,
  listarVacunasMascota,
  obtenerAtencionClinica,
} from "./historialClinicoService";

describe("historialClinicoService", () => {
  let adapterOriginal;
  let peticiones;

  beforeEach(() => {
    adapterOriginal = api.defaults.adapter;
    peticiones = [];
    api.defaults.adapter = async (config) => {
      peticiones.push(config);
      return { config, data: { ok: true }, status: 200, headers: {} };
    };
  });

  afterEach(() => {
    api.defaults.adapter = adapterOriginal;
  });

  it("consulta el historial y las vacunas de una mascota con rutas v1", async () => {
    await listarHistorialClinico(10, "token");
    await listarVacunasMascota(10, "token");

    expect(peticiones).toHaveLength(2);
    expect(peticiones.map(({ method, url }) => ({ method, url }))).toEqual([
      { method: "get", url: "/v1/mascotas/10/historial" },
      { method: "get", url: "/v1/mascotas/10/vacunas" },
    ]);
    expect(peticiones[0].headers.get("Authorization")).toBe("Bearer token");
  });

  it("consulta el detalle de una atenciÃ³n clÃ­nica", async () => {
    await obtenerAtencionClinica(7, "token");

    expect(peticiones[0]).toMatchObject({ method: "get", url: "/v1/atenciones/7" });
    expect(peticiones[0].headers.get("Authorization")).toBe("Bearer token");
  });
});
