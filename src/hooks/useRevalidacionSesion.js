import { createContext, createElement, useContext, useEffect, useRef, useState } from "react";
import { consultarSesion } from "../services/authService";
import { obtenerSesion, guardarSesion } from "../utils/autenticacion";

const ContextoVerificacionesSesion = createContext(null);

export function ProveedorVerificacionesSesion({ children }) {
  const verificaciones = useRef(new Map());
  return createElement(
    ContextoVerificacionesSesion.Provider,
    { value: verificaciones.current },
    children
  );
}

export function useRevalidacionSesion(token) {
  const sesionesVerificadas = useContext(ContextoVerificacionesSesion) ?? new Map();
  const [respuesta, setRespuesta] = useState(() =>
    token && sesionesVerificadas.has(token)
      ? { token, intento: 0, usuario: sesionesVerificadas.get(token) }
      : null
  );
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!token) return;
    if (intento === 0 && sesionesVerificadas.has(token)) {
      setRespuesta({ token, intento, usuario: sesionesVerificadas.get(token) });
      return;
    }
    const peticion = new AbortController();

    async function revalidar() {
      try {
        const usuario = await consultarSesion(token, peticion.signal);
        const vigente = obtenerSesion();
        if (peticion.signal.aborted || vigente?.token !== token) return;
        if (!usuario?.rol) throw new Error("Respuesta de sesión incompleta.");
        guardarSesion({ token, usuario });
        sesionesVerificadas.set(token, usuario);
        setRespuesta({ token, intento, usuario });
      } catch (fallo) {
        if (peticion.signal.aborted) return;
        setRespuesta({ token, intento, error: fallo.response?.status === 403
          ? "Tu cuenta no tiene permiso para acceder."
          : "No se pudo verificar tu sesión." });
      }
    }

    revalidar();
    return () => peticion.abort();
  }, [token, intento]);

  const actual = respuesta?.token === token && respuesta?.intento === intento;
  return { respuesta: actual ? respuesta : null, reintentar: () => setIntento((valor) => valor + 1) };
}
