export const ROLES = {
  ADMIN: "ADMIN",
  CLIENTE: "CLIENTE",
};

export function tieneRol(sesion, rolesPermitidos) {
  return rolesPermitidos.includes(sesion?.usuario?.rol);
}
