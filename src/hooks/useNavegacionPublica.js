import { useLocation, useNavigate } from "react-router-dom";
import { useSesion } from "./useSesion";
import { ROLES, tieneRol } from "../utils/permisos";
import { useClienteCitas } from "./useClienteCitas";

export function useNavegacionPublica(navegacion) {
  const navegar = useNavigate();
  const ubicacion = useLocation();

  const cliente = useClienteCitas();
  const sesion = useSesion();
  const enlaces = (navegacion?.enlaces ?? [])
    .filter((enlace) => !enlace.soloClientes || cliente)
    .map((enlace) => ({
      ...enlace,
      activo: ubicacion.pathname === enlace.enlace || ubicacion.pathname.startsWith(`${enlace.enlace}/`),
    }));

  if (tieneRol(sesion, [ROLES.RECEPCIONISTA])) {
    enlaces.push({
      id: "solicitudes-recepcion",
      etiqueta: "Solicitudes",
      enlace: "/admin/solicitudes",
      claseIcono: "bi bi-receipt",
    });
  }

  return {
    navegar,
    navegacion: { ...navegacion, enlaces },
  };
}
