import { afterEach, beforeEach, describe, expect, it } from "vitest";
import api from "./api";
import {
  agregarMedicamentoClinico,
  agregarVacunaClinica,
  anularMedicamentoClinico,
  actualizarAtencionClinica,
  corregirMedicamentoClinico,
  crearAtencionClinica,
} from "./historialClinicoService";

describe("historialClinicoService: operaciones de personal", () => {
  let adaptadorOriginal;
  let peticiones;

  beforeEach(() => {
    adaptadorOriginal = api.defaults.adapter;
    peticiones = [];
    api.defaults.adapter = async (config) => {
      peticiones.push(config);
      return { config, data: { ok: true }, status: 200, headers: {} };
    };
  });

  afterEach(() => { api.defaults.adapter = adaptadorOriginal; });

  it("usa los endpoints y payloads de registro, actualización y líneas clínicas", async () => {
    await crearAtencionClinica(10, {
      fechaAtencion: "2026-12-01T10:30:00",
      motivoConsulta: "Control",
      diagnostico: "Sano",
      tratamiento: null,
      proximoControl: null,
      observaciones: null,
      solicitudId: 44,
      medicamentos: [],
      vacunas: [],
    }, "token");
    await actualizarAtencionClinica(7, {
      version: 0,
      fechaAtencion: "2026-12-01T10:30:00",
      motivoConsulta: "Control corregido",
      diagnostico: "Sano",
      tratamiento: null,
      proximoControl: null,
      observaciones: null,
    }, "token");
    await agregarMedicamentoClinico(7, { nombreHistorico: "Amoxicilina" }, "token");
    await agregarVacunaClinica(7, { nombreHistorico: "Triple", fechaAdministracion: "2026-12-01" }, "token");

    expect(peticiones.map(({ method, url }) => ({ method, url }))).toEqual([
      { method: "post", url: "/v1/mascotas/10/atenciones" },
      { method: "put", url: "/v1/atenciones/7" },
      { method: "post", url: "/v1/atenciones/7/medicamentos" },
      { method: "post", url: "/v1/atenciones/7/vacunas" },
    ]);
    expect(JSON.parse(peticiones[1].data)).toMatchObject({ version: 0, motivoConsulta: "Control corregido" });
    expect(peticiones[0].data).toContain('"solicitudId":44');
    expect(peticiones.every(({ method }) => method !== "delete")).toBe(true);
  });

  it("envía motivo y versión para anulación, y reemplazo en la corrección transaccional", async () => {
    await anularMedicamentoClinico(7, 11, { version: 0, motivoAnulacion: "Error de digitación" }, "token");
    await corregirMedicamentoClinico(7, 11, {
      version: 0,
      motivoAnulacion: "Dosis incorrecta",
      reemplazo: { nombreHistorico: "Amoxicilina", dosis: "20 mg" },
    }, "token");

    expect(peticiones[0]).toMatchObject({ method: "patch", url: "/v1/atenciones/7/medicamentos/11/anular" });
    expect(JSON.parse(peticiones[0].data)).toEqual({ version: 0, motivoAnulacion: "Error de digitación" });
    expect(peticiones[1]).toMatchObject({ method: "post", url: "/v1/atenciones/7/medicamentos/11/correcciones" });
    expect(JSON.parse(peticiones[1].data)).toEqual(expect.objectContaining({ version: 0, motivoAnulacion: "Dosis incorrecta", reemplazo: expect.any(Object) }));
  });
});
