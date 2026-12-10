const estadoPorAccion = {
  aprobar: "CONFIRMADA",
  postergar: "REPROGRAMADA",
  completar: "COMPLETADA",
  cancelar: "CANCELADA",
};

export function crearCitaDto({ mascotaId, servicioId, fechaHora, motivo }) {
  return {
    mascotaId: Number(mascotaId),
    servicioId: Number(servicioId),
    fechaHora,
    motivo: motivo?.trim(),
  };
}

export function crearCambioCitaDto(accion, fechaHora) {
  const estado = estadoPorAccion[accion];
  if (!estado) throw new Error("La acción de cambio de cita no es válida.");
  return accion === "postergar" ? { estado, fechaHora } : { estado };
}
