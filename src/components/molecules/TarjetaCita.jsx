import { Link } from "react-router-dom";
import { formatearDuracionCita, formatearFechaHoraCita } from "../../utils/citasApi";
import { formatearPrecio } from "../../utils/formatoPrecio";

function TarjetaCita({ cita }) {

  const variantes = {
    Pendiente: 'warning',
    Confirmada: 'success',
    Realizada: 'primary',
    Completada: 'primary',
    Reprogramada: 'info',
    Cancelada: 'danger'
  };

  return (
    <div className="card shadow-sm border-0 mb-3">
      <div className="card-body">

        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
          <div>
            <h2 className="h5 card-title mb-1">
              {cita.mascota || 'Servicio veterinario'}
            </h2>

            <small className="text-muted">
              Solicitud #{cita.id}
            </small>
          </div>

          <span className={`badge text-bg-${variantes[cita.estado] || 'secondary'}`}>
            {cita.estado || 'Pendiente'}
          </span>
        </div>

        <hr />

        <p className="mb-1">
          <strong>Servicio:</strong> {cita.servicio || 'Servicio no registrado'}
        </p>
        <p className="mb-1">
          <strong>Motivo:</strong> {cita.motivo || 'No especificado'}
        </p>

        <p className="mb-1">
          <strong>Correo:</strong> {cita.correo || 'No especificado'}
        </p>

        <p className="mb-1">
          <strong>Fecha:</strong> {cita.fecha || 'No especificada'}
        </p>

        <p className="mb-1">
          <strong>Término:</strong> {formatearFechaHoraCita(cita.fechaFin)}
        </p>

        <p className="mb-1">
          <strong>Duración:</strong> {formatearDuracionCita(cita.duracionReservadaMinutos)}
        </p>

        <p className="mb-1">
          <strong>Precio histórico:</strong> {cita.precioHistorico == null ? 'Precio no registrado' : formatearPrecio(cita.precioHistorico)}
        </p>

        <p className="text-muted small mt-3 mb-0">
          Solicitud registrada: {
            cita.creadaEn
              ? new Date(cita.creadaEn).toLocaleString('es-CL')
              : 'Sin información'
          }
        </p>

        <Link to={`/historial-citas/${cita.id}`} className="btn btn-outline-primary mt-3">
          Ver comprobante
        </Link>
      </div>
    </div>
  );
}

export default TarjetaCita;
