import PlantillaPublica from '../components/templates/PlantillaPublica';
import ListaCitas from '../components/organisms/ListaCitas';
import { useListaCitasApi } from '../hooks/useCitasApi';
import { useTituloPagina } from '../hooks/useTituloPagina';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

const estados = ['Todas', 'Pendiente', 'Confirmada', 'Reprogramada', 'Completada', 'Cancelada'];

function textoBuscable(valor) {
  return String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
}

function ahoraChile() {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date()).reduce((resultado, parte) => ({ ...resultado, [parte.type]: parte.value }), {});
  return `${partes.year}-${partes.month}-${partes.day}T${partes.hour}:${partes.minute}:${partes.second}`;
}

function esProxima(cita) {
  return ['Pendiente', 'Confirmada', 'Reprogramada'].includes(cita.estado) && String(cita.fechaHora ?? '') > ahoraChile();
}

export default function PaginaHistorialCitas() {
  const { datos, error, cargando, reintentar } = useListaCitasApi();
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('Todas');
  const [temporal, setTemporal] = useState('Todas');
  const [orden, setOrden] = useState('reciente');
  useTituloPagina('Historial de mis citas');

  const citasVisibles = useMemo(() => {
    const consulta = textoBuscable(busqueda);
    return [...(datos ?? [])]
      .filter((cita) => !consulta || [cita.id, cita.mascota, cita.servicio].some((valor) => textoBuscable(valor).includes(consulta)))
      .filter((cita) => estado === 'Todas' || cita.estado === estado)
      .filter((cita) => temporal === 'Todas' || (temporal === 'Proximas' ? esProxima(cita) : !esProxima(cita)))
      .sort((a, b) => {
        const diferencia = String(a.fechaHora ?? '').localeCompare(String(b.fechaHora ?? ''));
        const ordenFecha = orden === 'reciente' ? -diferencia : diferencia;
        return ordenFecha || Number(b.id) - Number(a.id);
      });
  }, [busqueda, datos, estado, orden, temporal]);

  function limpiarFiltros() {
    setBusqueda(''); setEstado('Todas'); setTemporal('Todas'); setOrden('reciente');
  }

  return (
    <PlantillaPublica>
      <section aria-labelledby="titulo-historial-citas">
        <h1 id="titulo-historial-citas" className="fw-bold mb-4">Historial de mis citas</h1>
        {cargando && <p role="status">Cargando citas…</p>}
        {error && (
          <div className="alert alert-danger" role="alert">
            <p>{error}</p>
            <button type="button" className="btn btn-outline-danger" onClick={reintentar}>Reintentar</button>
          </div>
        )}
        {datos && datos.length === 0 && (
          <div className="alert alert-info">
            No hay solicitudes de citas registradas. <Link to="/reservar-cita" className="alert-link">Reservar una cita</Link>
          </div>
        )}
        {datos && datos.length > 0 && (
          <>
            <div className="row g-3 mb-4" aria-label="Filtros del historial">
              <div className="col-12 col-md-5">
                <label className="form-label" htmlFor="buscar-cita">Buscar por mascota, servicio o ID</label>
                <input id="buscar-cita" className="form-control" value={busqueda} onChange={(event) => setBusqueda(event.target.value)} />
              </div>
              <div className="col-12 col-md-3">
                <label className="form-label" htmlFor="filtro-estado-cita">Estado</label>
                <select id="filtro-estado-cita" className="form-select" value={estado} onChange={(event) => setEstado(event.target.value)}>
                  {estados.map((valor) => <option key={valor} value={valor}>{valor}</option>)}
                </select>
              </div>
              <div className="col-12 col-md-2">
                <label className="form-label" htmlFor="filtro-temporal-cita">Periodo</label>
                <select id="filtro-temporal-cita" className="form-select" value={temporal} onChange={(event) => setTemporal(event.target.value)}>
                  <option value="Todas">Todas</option><option value="Proximas">Próximas</option><option value="Anteriores">Anteriores</option>
                </select>
              </div>
              <div className="col-12 col-md-2">
                <label className="form-label" htmlFor="orden-cita">Orden</label>
                <select id="orden-cita" className="form-select" value={orden} onChange={(event) => setOrden(event.target.value)}>
                  <option value="reciente">Más recientes</option><option value="antigua">Más antiguas</option>
                </select>
              </div>
              <div className="col-12 d-flex justify-content-end">
                <button type="button" className="btn btn-outline-secondary" onClick={limpiarFiltros}>Limpiar filtros</button>
              </div>
            </div>
            {citasVisibles.length === 0
              ? <div className="alert alert-info">No encontramos citas con esos criterios. <button type="button" className="btn btn-link p-0 align-baseline" onClick={limpiarFiltros}>Limpiar filtros</button></div>
              : <ListaCitas citas={citasVisibles} />}
          </>
        )}
      </section>
    </PlantillaPublica>
  );
}
