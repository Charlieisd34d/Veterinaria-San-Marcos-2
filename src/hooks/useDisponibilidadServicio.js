import { useEffect, useState } from "react";
import { consultarDisponibilidad } from "../services/servicioService";

export function useDisponibilidadServicio(servicioId, fecha, token, habilitada = true) {
  const [respuesta, setRespuesta] = useState({ clave: "", datos: null, error: "" });
  const [intento, setIntento] = useState(0);
  const clave = `${servicioId ?? ""}:${fecha ?? ""}:${intento}`;
  const consultar = habilitada && Boolean(servicioId && fecha && token);
  const actual = respuesta.clave === clave ? respuesta : { clave, datos: null, error: "" };

  useEffect(() => {
    if (!consultar) return undefined;
    const controller = new AbortController();
    setRespuesta({ clave, datos: null, error: "" });
    consultarDisponibilidad(servicioId, fecha, token, controller.signal)
      .then((datos) => {
        const corresponde = String(datos?.servicioId) === String(servicioId) && datos?.fecha === fecha;
        if (!controller.signal.aborted) {
          setRespuesta(corresponde
            ? { clave, datos, error: "" }
            : { clave, datos: null, error: "La respuesta de disponibilidad no corresponde a la consulta actual." });
        }
      })
      .catch((fallo) => {
        if (!controller.signal.aborted) setRespuesta({ clave, datos: null, error: fallo.response?.data?.mensaje || "No se pudo consultar la disponibilidad." });
      });
    return () => controller.abort();
  }, [clave, consultar, fecha, servicioId, token]);

  return {
    datos: actual.datos,
    error: actual.error,
    cargando: consultar && !actual.datos && !actual.error,
    reintentar: () => setIntento((valor) => valor + 1),
  };
}
