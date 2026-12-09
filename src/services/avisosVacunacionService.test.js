import { afterEach, describe, expect, it } from "vitest";
import api from "./api";
import { listarAvisosVacunacion } from "./historialClinicoService";

describe("listarAvisosVacunacion", () => {
  const anterior = api.defaults.adapter;
  afterEach(() => { api.defaults.adapter = anterior; });

  it("consulta solo GET /v1/vacunas/avisos con Bearer y señal de cancelación", async () => {
    const peticiones = [];
    const controller = new AbortController();
    const datos = [{ mascotaId: 10, vacunaId: 5, estado: "PROXIMA" }];
    api.defaults.adapter = async (config) => {
      peticiones.push(config);
      return { config, data: datos, status: 200, headers: {} };
    };

    expect(await listarAvisosVacunacion("token", controller.signal)).toBe(datos);
    expect(peticiones).toHaveLength(1);
    expect(peticiones[0]).toMatchObject({ method: "get", url: "/v1/vacunas/avisos", signal: controller.signal });
    expect(peticiones[0].headers.get("Authorization")).toBe("Bearer token");
  });
});
