import { afterEach, beforeEach, describe, expect, it } from "vitest";
import api from "./api";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion } from "../utils/autenticacion";
import { obtenerReporteAdministrativo } from "./reporteService";
import { listarProductosCriticos } from "./productoService";

describe("servicios administrativos del backend v1", () => {
  let adapterOriginal;
  let peticiones;
  let token;

  beforeEach(() => {
    adapterOriginal = api.defaults.adapter;
    peticiones = [];
    token = crearTokenPrueba();
    guardarSesion({ token, usuario: { id: 1, rol: "ADMIN" } });
    api.defaults.adapter = async (config) => {
      peticiones.push(config);
      return { config, data: [], status: 200, headers: {} };
    };
  });

  afterEach(() => {
    api.defaults.adapter = adapterOriginal;
    localStorage.clear();
  });

  it("consulta los indicadores y envía el período junto con Bearer", async () => {
    await obtenerReporteAdministrativo(token, { desde: "2026-01-01", hasta: "" });

    expect(peticiones[0]).toMatchObject({
      method: "get",
      url: "/v1/reportes",
      params: { desde: "2026-01-01" },
    });
    expect(peticiones[0].headers.get("Authorization")).toBe(`Bearer ${token}`);
  });

  it("consulta productos críticos usando su endpoint protegido", async () => {
    await listarProductosCriticos(token);

    expect(peticiones[0]).toMatchObject({
      method: "get",
      url: "/v1/productos/criticos",
    });
    expect(peticiones[0].headers.get("Authorization")).toBe(`Bearer ${token}`);
  });
});
