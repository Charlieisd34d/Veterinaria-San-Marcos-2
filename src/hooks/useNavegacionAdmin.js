import { ROLES, ROLES_GESTION_CITAS, tieneRol } from "../utils/permisos";
import { useSesion } from "./useSesion";
import { useNavigate, useLocation } from "react-router-dom";

export function useNavegacionAdmin(admin) {
  const navegar = useNavigate();
  const ubicacion = useLocation();

  const sesion = useSesion();
  const enlaces = admin.enlaces
    .filter(({ enlace }) => tieneRol(sesion, ["/admin/solicitudes", "/admin/historial-clinico"].includes(enlace) ? ROLES_GESTION_CITAS : [ROLES.ADMIN]))
    .map((enlace) => ({
      ...enlace,
      activo: ubicacion.pathname === enlace.enlace
        || (enlace.enlace !== "/admin" && ubicacion.pathname.startsWith(`${enlace.enlace}/`)),
    }));

  return { navegar, admin: { ...admin, enlaces } };
}
