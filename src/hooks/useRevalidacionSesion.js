import { useEffect, useState } from "react";
import { consultarSesion } from "../services/authService";
import { obtenerSesion, guardarSesion } from "../utils/autenticacion";

export function useRevalidacionSesion(token, ruta) {
  const [respuesta, setRespuesta] = useState(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!token) return;
    const peticion = new AbortController();

    async function revalidar() {
      try {
        const usuario = await consultarSesion(token, peticion.signal);
        const vigente = obtenerSesion();
        if (peticion.signal.aborted || vigente?.token !== token) return;
        if (!usuario?.rol) throw new Error("Respuesta de sesión incompleta.");
        guardarSesion({ token, usuario });
        setRespuesta({ token, ruta, intento, usuario });
      } catch (fallo) {
        if (peticion.signal.aborted) return;
        setRespuesta({ token, ruta, intento, error: fallo.response?.status === 403
          ? "Tu cuenta no tiene permiso para acceder."
          : "No se pudo verificar tu sesión." });
      }
    }

    revalidar();
    return () => peticion.abort();
  }, [token, ruta, intento]);

  const actual = respuesta?.token === token && respuesta?.ruta === ruta && respuesta?.intento === intento;
  return { respuesta: actual ? respuesta : null, reintentar: () => setIntento((valor) => valor + 1) };
}
