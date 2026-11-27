import { useEffect, useState } from "react";
import { listarCitasApi, obtenerCitaApi } from "../services/solicitudesApi";
import { mensajeErrorCita, presentarCita } from "../utils/citasApi";
import { useSesion } from "./useSesion";

function useLecturaCitas(consultar, id) {
  const token = useSesion()?.token;
  const [respuesta, setRespuesta] = useState(null);
  const [intento, setIntento] = useState(0);
  const clave = `${id ?? "lista"}:${intento}`;
  const actual = respuesta?.clave === clave && respuesta?.token === token ? respuesta : null;

  useEffect(() => {
    if (!token) return;
    const peticion = new AbortController();
    consultar(id, token, peticion.signal)
      .then((datos) => {
        if (!peticion.signal.aborted) setRespuesta({ clave, token, datos });
      })
      .catch((fallo) => {
        if (!peticion.signal.aborted) setRespuesta({ clave, token, error: mensajeErrorCita(fallo) });
      });
    return () => peticion.abort();
  }, [clave, consultar, id, token]);

  return {
    datos: actual?.datos,
    error: actual?.error,
    cargando: Boolean(token && !actual),
    reintentar: () => setIntento((valor) => valor + 1),
    actualizar: (datos) => setRespuesta({ clave, token, datos }),
  };
}

async function consultarLista(_, token, signal) {
  const citas = await listarCitasApi(token, signal);
  return citas.map(presentarCita);
}

async function consultarDetalle(id, token, signal) {
  if (!/^[1-9]\d*$/.test(id)) return null;
  return obtenerCitaApi(id, token, signal);
}

export function useListaCitasApi() {
  return useLecturaCitas(consultarLista);
}

export function useDetalleCitaApi(id) {
  return useLecturaCitas(consultarDetalle, id);
}
