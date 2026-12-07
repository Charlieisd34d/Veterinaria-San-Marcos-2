const nombresEstado = {
  PENDIENTE: "Pendiente",
  CONFIRMADA: "Confirmada",
  REPROGRAMADA: "Reprogramada",
  COMPLETADA: "Completada",
  CANCELADA: "Cancelada",
};

const operacionesPorEstado = {
  PENDIENTE: ["aprobar", "postergar", "cancelar"],
  CONFIRMADA: ["postergar", "completar", "cancelar"],
  REPROGRAMADA: ["aprobar", "cancelar"],
};

const destinoOperacion = {
  aprobar: "CONFIRMADA",
  postergar: "REPROGRAMADA",
  completar: "COMPLETADA",
  cancelar: "CANCELADA",
};

export function formatearFechaHoraCita(valor) {
  if (!valor) return "No registrada";
  const [fecha, hora = ""] = String(valor).split("T");
  return `${fecha} ${hora.slice(0, 5)}`.trim();
}

export function formatearDuracionCita(valor) {
  return valor == null ? "Duración no registrada" : `${valor} minutos`;
}

export function presentarCita(cita) {
  return {
    ...cita,
    cliente: cita.clienteNombre,
    servicio: cita.servicio || "Servicio no registrado",
    correo: cita.clienteCorreo,
    fecha: cita.fechaHora?.slice(0, 16).replace("T", " "),
    fechaFin: cita.fechaHoraFin,
    creadaEn: cita.fechaCreacion,
    estado: nombresEstado[cita.estado] ?? cita.estado,
  };
}

export function operacionesCita(estado, puedeEliminar) {
  const operaciones = operacionesPorEstado[estado] ?? [];
  return puedeEliminar ? [...operaciones, "eliminar"] : operaciones;
}

export function crearCambioCitaDto(accion, fechaHora) {
  return accion === "postergar"
    ? { estado: destinoOperacion[accion], fechaHora }
    : { estado: destinoOperacion[accion] };
}

export function mensajeErrorCita(fallo) {
  if (fallo.response?.status === 403) return "Tu cuenta no tiene permiso para esta operación.";
  if (fallo.response?.status === 404) return "No existe una solicitud con ese número.";
  return fallo.response?.data?.mensaje ?? "No se pudo realizar la operación con la cita. Inténtalo de nuevo.";
}
