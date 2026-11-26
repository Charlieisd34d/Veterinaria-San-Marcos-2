import { obtenerSesion } from './autenticacion';
import { ROLES, tieneRol } from './permisos';

export function obtenerClienteCitas() {
  const sesion = obtenerSesion();
  if (!tieneRol(sesion, [ROLES.CLIENTE])) return null;
  const { usuario } = sesion;

  const { id } = usuario;
  if (typeof id === 'string' && id.trim()) return usuario;
  if (Number.isSafeInteger(id)) return usuario;
  return null;
}
