const estadoPorAccion = {
  aprobar: "CONFIRMADA",
  postergar: "REPROGRAMADA",
  completar: "COMPLETADA",
  cancelar: "CANCELADA",
};

export function crearCitaDto({ mascota, fechaHora, motivo }) {
  return {
    mascota: mascota?.trim(),
    fechaHora,
    motivo: motivo?.trim(),
  };
}

export function crearCambioCitaDto(accion, fechaHora) {
  const estado = estadoPorAccion[accion];
  if (!estado) throw new Error("La acción de cambio de cita no es válida.");
  return accion === "postergar" ? { estado, fechaHora } : { estado };
}
