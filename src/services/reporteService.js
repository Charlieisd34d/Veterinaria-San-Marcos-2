import api from "./api";
import { crearFiltrosReporteDto } from "../dto/reporteDto";

export async function obtenerReporteAdministrativo(token, filtros = {}, signal) {
  const { data } = await api.get("/v1/reportes", {
    headers: { Authorization: `Bearer ${token}` },
    params: crearFiltrosReporteDto(filtros),
    signal,
  });
  return data;
}
