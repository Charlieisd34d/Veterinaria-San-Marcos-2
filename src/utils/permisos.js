export const ROLES = {
  ADMIN: "ADMIN",
  RECEPCIONISTA: "RECEPCIONISTA",
  CLIENTE: "CLIENTE",
};

export function tieneRol(sesion, rolesPermitidos) {
  return rolesPermitidos.includes(sesion?.usuario?.rol);
}
