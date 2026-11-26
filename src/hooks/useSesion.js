import { useEffect } from "react";
import { limpiarSesionVencida, obtenerSesion, obtenerVencimientoSesion } from "../utils/autenticacion";
import { useCambiosAlmacenamiento } from "./useCambiosAlmacenamiento";

export function useSesion() {
  useCambiosAlmacenamiento();
  return obtenerSesion();
}

export function useVencimientoSesion() {
  const token = useSesion()?.token;

  useEffect(() => {
    limpiarSesionVencida();
    if (!token) return;

    const venceEn = obtenerVencimientoSesion(token);
    let temporizador;
    function programar() {
      const restante = venceEn - Date.now();
      if (restante <= 0) {
        limpiarSesionVencida();
        return;
      }
      temporizador = window.setTimeout(programar, Math.min(restante, 2_147_483_647));
    }
    programar();
    return () => window.clearTimeout(temporizador);
  }, [token]);
}
