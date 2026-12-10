
import TituloSeccion from "../atoms/TituloSeccion";
import Parrafo from "../atoms/Parrafo";
import Boton from "../atoms/Boton";
import FilaDato from "../molecules/FilaDato";
import { formatearDuracionCita, formatearFechaHoraCita } from "../../utils/citasApi";
import { formatearPrecio } from "../../utils/formatoPrecio";

function ComprobanteSolicitud(props) {
  if (!props.solicitud) {
    return (
      <section>
        <TituloSeccion texto={props.textos.titulo} />
        <Parrafo texto={props.textos.noEncontrada} />
        <Boton texto={props.textos.volver} variante="outline-secondary" onClick={props.onVolver} />
      </section>
    );
  }

  return (
    <section className={props.esCita ? "comprobante-cita-print" : undefined}>
      <TituloSeccion texto={props.textos.titulo} />
      <div className="card p-4 shadow-sm mb-3">
        {props.esCita && <p className="fw-bold mb-2">Veterinaria San Marcos</p>}
        <h3 className="h5 mb-3">{`${props.textos.numero} ${props.solicitud.id}`}</h3>
        <FilaDato etiqueta={props.textos.cliente} texto={props.solicitud.cliente} />
        <FilaDato etiqueta={props.textos.servicio} texto={props.solicitud.servicio} />
        {props.solicitud.mascota && <FilaDato etiqueta="Mascota" texto={props.solicitud.mascota} />}
        {props.solicitud.motivo && <FilaDato etiqueta="Motivo" texto={props.solicitud.motivo} />}
        {props.solicitud.correo && <FilaDato etiqueta="Correo de contacto" texto={props.solicitud.correo} />}
        <FilaDato etiqueta={props.textos.fecha} texto={props.solicitud.fecha} />
        {props.esCita && <>
          <FilaDato etiqueta="Hora de término" texto={formatearFechaHoraCita(props.solicitud.fechaFin)} />
          <FilaDato etiqueta="Duración" texto={formatearDuracionCita(props.solicitud.duracionReservadaMinutos)} />
          <FilaDato etiqueta="Precio histórico" texto={props.solicitud.precioHistorico == null ? "Precio no registrado" : formatearPrecio(props.solicitud.precioHistorico)} />
          <FilaDato etiqueta="Fecha de registro" texto={formatearFechaHoraCita(props.solicitud.creadaEn)} />
        </>}
        <FilaDato etiqueta={props.textos.estado} texto={props.solicitud.estado} />
        {props.esCita && props.solicitud.estado === "Pendiente" && <p className="alert alert-warning mt-3 mb-0">Esta solicitud todavía requiere confirmación.</p>}
      </div>
      {props.esCita && <p className="small text-muted comprobante-cita-no-imprimir">Este comprobante acredita el registro de una solicitud veterinaria. No constituye un comprobante de pago. El estado y horario corresponden a la información vigente al momento de consultar.</p>}
      <div className="d-flex flex-wrap gap-2 comprobante-cita-no-imprimir">
        {props.esCita && props.solicitud && <Boton texto="Imprimir comprobante" variante="success" onClick={props.onImprimir} />}
        <Boton texto={props.textos.volver} variante="outline-secondary" onClick={props.onVolver} />
      </div>
    </section>
  );
}

export default ComprobanteSolicitud;
