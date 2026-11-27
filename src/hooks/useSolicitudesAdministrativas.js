import { useSolicitudes } from '../context/SolicitudesContext';
import { useClientes } from '../context/ClientesContext';
import { filtrarSolicitudesRegistradas } from '../services/solicitudesService';
import { agregarNombreCliente } from '../utils/solicitudes';
import { ROLES, tieneRol } from '../utils/permisos';
import { useListaCitasApi } from './useCitasApi';
import { useSesion } from './useSesion';

export function usePedidosLocales() {
  const { solicitudes } = useSolicitudes();
  const { clientes } = useClientes();
  return agregarNombreCliente(filtrarSolicitudesRegistradas(solicitudes), clientes);
}

export function useSolicitudesAdministrativas() {
  const citas = useListaCitasApi();
  const pedidos = usePedidosLocales();
  const esAdmin = tieneRol(useSesion(), [ROLES.ADMIN]);
  const filas = (citas.datos ?? []).map((cita) => ({
    ...cita, claveFila: `cita-${cita.id}`, ruta: `/admin/solicitudes/${cita.id}`,
  }));
  if (esAdmin) {
    filas.push(...pedidos.map((pedido) => ({
      ...pedido, claveFila: `pedido-${pedido.id}`, ruta: `/admin/pedidos/${pedido.id}`,
    })));
  }
  return { filas, error: citas.error, cargando: citas.cargando, reintentar: citas.reintentar };
}
