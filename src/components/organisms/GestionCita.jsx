import { useState } from "react";
import Boton from "../atoms/Boton";
import ModalComun from "../molecules/ModalComun";

const etiquetas = {
  aprobar: "Aprobar cita",
  postergar: "Postergar cita",
  completar: "Marcar completada",
  cancelar: "Cancelar cita",
};

function GestionCita({ operaciones, onConfirmar }) {
  const [accion, setAccion] = useState("");
  const [fechaHora, setFechaHora] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  function abrir(operacion) {
    setAccion(operacion);
    setFechaHora("");
    setError("");
    setMensaje("");
  }

  async function guardar(evento) {
    evento.preventDefault();
    if (guardando) return;
    if (accion === "postergar" && !(Date.parse(fechaHora) > Date.now())) {
      setError("Selecciona una fecha y hora futuras.");
      return;
    }
    setGuardando(true);
    setError("");
    try {
      const actualizada = await onConfirmar({ accion, fechaHora });
      if (!actualizada) return;
      setMensaje(accion === "cancelar"
        ? "La cita fue cancelada correctamente. Su historial y comprobante se mantienen disponibles."
        : `Cita actualizada. Estado: ${actualizada.estado}.`);
      setAccion("");
    } catch (fallo) {
      setError(fallo.message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section className="mt-4" aria-label="Gestión de la cita">
      {mensaje && <p className="alert alert-success" role="status">{mensaje}</p>}
      <div className="d-flex flex-wrap gap-2">
        {operaciones.map((operacion) => (
          <Boton
            key={operacion}
            texto={etiquetas[operacion]}
            variante={operacion === "cancelar" ? "outline-danger" : "outline-primary"}
            onClick={() => abrir(operacion)}
            deshabilitado={guardando}
          />
        ))}
      </div>
      <ModalComun show={Boolean(accion)} onHide={() => !guardando && setAccion("")} titulo={etiquetas[accion]}>
        <form onSubmit={guardar}>
          {accion === "cancelar" && <p>¿Estás seguro de que deseas cancelar esta cita? El horario reservado quedará liberado, pero la solicitud y su comprobante permanecerán disponibles en el historial del cliente.</p>}
          {accion === "postergar" && (
            <div className="mb-3">
              <label className="form-label" htmlFor="nueva-fecha-cita">Nueva fecha y hora</label>
              <input
                className="form-control"
                id="nueva-fecha-cita"
                type="datetime-local"
                value={fechaHora}
                onChange={(evento) => setFechaHora(evento.target.value)}
                required
              />
            </div>
          )}
          {error && <p className="alert alert-danger" role="alert">{error}</p>}
          <div className="d-flex justify-content-end gap-2">
            <Boton texto="Volver" deshabilitado={guardando} variante="outline-secondary" onClick={() => setAccion("")} />
            <Boton texto="Confirmar cambio" deshabilitado={guardando} tipo="submit" variante={accion === "cancelar" ? "danger" : "primary"} />
          </div>
        </form>
      </ModalComun>
    </section>
  );
}

export default GestionCita;
