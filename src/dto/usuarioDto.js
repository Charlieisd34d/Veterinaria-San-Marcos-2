export function crearLoginDto({ correo, password }) {
  return { correo: correo.trim(), password };
}

export function crearActualizacionUsuarioDto({ nombre, correo, rol }) {
  return { nombre: nombre.trim(), correo: correo.trim(), ...(rol ? { rol } : {}) };
}

export function crearRegistroUsuarioDto(valores) {
  return { ...crearActualizacionUsuarioDto({ nombre: valores.nombre, correo: valores.correo }), password: valores.password };
}
