import { useNavigate, useParams } from "react-router-dom";
import GestionCita from "../components/organisms/GestionCita";
import ComprobanteSolicitud from "../components/organisms/ComprobanteSolicitud";
import PlantillaPublica from "../components/templates/PlantillaPublica";
import { useDetalleCitaApi } from "../hooks/useCitasApi";
import { usePedidosLocales } from "../hooks/useSolicitudesAdministrativas";
import { useSesion } from "../hooks/useSesion";
import { useTituloPagina } from "../hooks/useTituloPagina";
import { cambiarEstadoCitaApi, eliminarCitaApi, obtenerCitaApi } from "../services/solicitudesApi";
import { crearCambioCitaDto, mensajeErrorCita, operacionesCita, presentarCita } from "../utils/citasApi";
import { ROLES, tieneRol } from "../utils/permisos";
import config from "../data/admin/solicitudesConfig.json";

const textos = config.comprobante;

function Comprobante({ solicitud, error, cargando, volver, esCita = false, textosComprobante = textos }) {
  const navigate = useNavigate();
  const textosPresentacion = esCita
    ? { ...textosComprobante, titulo: "Comprobante de solicitud de cita" }
    : textosComprobante;
  useTituloPagina(textosPresentacion.titulo);

  if (cargando) return <p role="status">Cargando comprobante…</p>;

  return (
    <ComprobanteSolicitud
      solicitud={solicitud}
      esCita={esCita}
      textos={error ? { ...textosPresentacion, noEncontrada: error } : textosPresentacion}
      onVolver={() => navigate(volver)}
      onImprimir={() => window.print()}
    />
  );
}

export function ComprobanteSolicitudAdmin() {
  const navigate = useNavigate();
  const { id } = useParams();
  const sesion = useSesion();
  const cita = useDetalleCitaApi(id);
  const { datos } = cita;

  async function confirmarOperacion({ accion, fechaHora }) {
    try {
      if (accion === "eliminar") {
        await eliminarCitaApi(id, sesion.token);
        navigate("/admin/solicitudes", { replace: true, state: { citaEliminada: true } });
        return null;
      }

      const actualizada = await cambiarEstadoCitaApi(id, crearCambioCitaDto(accion, fechaHora), sesion.token);
      cita.actualizar(actualizada);
      return presentarCita(actualizada);
    } catch (fallo) {
      if (fallo.response?.status === 409) {
        try {
          cita.actualizar(await obtenerCitaApi(id, sesion.token));
        } catch {
          // Conserva el mensaje del conflicto original cuando falla la recarga.
        }
      }
      throw new Error(mensajeErrorCita(fallo));
    }
  }

  return (
    <>
      <Comprobante
        solicitud={datos && presentarCita(datos)}
        error={cita.error}
        cargando={cita.cargando}
        volver="/admin/solicitudes"
        esCita
      />
      {datos && (
        <GestionCita
          key={id}
          operaciones={operacionesCita(datos.estado, tieneRol(sesion, [ROLES.ADMIN]))}
          onConfirmar={confirmarOperacion}
        />
      )}
    </>
  );
}

export function ComprobantePedidoAdmin() {
  const { id } = useParams();
  const pedido = usePedidosLocales().find((fila) => String(fila.id) === id);
  return (
    <Comprobante solicitud={pedido} volver="/admin/solicitudes" esCita={false} />
  );
}

export function ComprobanteCitaCliente() {
  const { id } = useParams();
  const cita = useDetalleCitaApi(id);
  return (
    <PlantillaPublica>
      <Comprobante
        solicitud={cita.datos && presentarCita(cita.datos)}
        error={cita.error}
        cargando={cita.cargando}
        volver="/historial-citas"
        esCita
        textosComprobante={{ ...textos, volver: "Volver a Mis Citas" }}
      />
    </PlantillaPublica>
  );
}
