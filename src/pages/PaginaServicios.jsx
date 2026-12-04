import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PlantillaPublica from '../components/templates/PlantillaPublica';
import FormularioCita from '../components/organisms/FormularioCita';
import TarjetaServicio from '../components/molecules/TarjetaServicio';
import ModalComun from '../components/molecules/ModalComun';
import datosFormularioCita from '../data/formularioCita.json';
import { crearCitaApi } from '../services/solicitudesApi';
import { listarServicios, obtenerServicio } from '../services/servicioService';
import { mensajeErrorCita } from '../utils/citasApi';
import { CLAVE_SESION, obtenerSesion } from '../utils/autenticacion';
import { obtenerClienteCitas } from '../utils/clienteCitas';
import { useClienteCitas } from '../hooks/useClienteCitas';
import { useTituloPagina } from '../hooks/useTituloPagina';
import { formatearPrecio } from '../utils/formatoPrecio';

function PaginaServicios() {
  useTituloPagina('Servicios');
  const cliente = useClienteCitas();
  const [solicitud, setSolicitud] = useState(null);
  const [confirmacion, setConfirmacion] = useState(null);
  const [servicios, setServicios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('');
  const [especie, setEspecie] = useState('');
  const [detalle, setDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState('');
  const [detalleAbierto, setDetalleAbierto] = useState(false);
  const detallePeticion = useRef({ id: 0, controller: null });
  const clienteId = cliente ? String(cliente.id) : null;

  useEffect(() => {
    const peticion = new AbortController();
    setCargando(true);
    setError('');
    listarServicios(peticion.signal)
      .then((datos) => {
        if (!Array.isArray(datos)) throw new Error('Listado inválido.');
        if (!peticion.signal.aborted) setServicios(datos.filter((servicio) => servicio.activo !== false));
      })
      .catch((fallo) => {
        if (!peticion.signal.aborted) setError(fallo.response?.data?.mensaje || 'No se pudo cargar el catálogo de servicios.');
      })
      .finally(() => {
        if (!peticion.signal.aborted) setCargando(false);
      });
    return () => peticion.abort();
  }, [intento]);

  useEffect(() => {
    function alCambiarSesion(evento) {
      if (evento.key !== null && evento.key !== CLAVE_SESION) return;
      setSolicitud(null);
      setConfirmacion(null);
    }
    window.addEventListener('storage', alCambiarSesion);
    return () => window.removeEventListener('storage', alCambiarSesion);
  }, []);

  useEffect(() => () => {
    detallePeticion.current.controller?.abort();
  }, []);

  function abrirModalParaServicio(tituloServicio) {
    const clienteActual = obtenerClienteCitas();
    if (!clienteActual || String(clienteActual.id) !== clienteId) return;

    setConfirmacion(null);
    setSolicitud({
      clienteId,
      token: obtenerSesion()?.token,
      servicio: tituloServicio,
    });
  }

  async function manejarEnvioCita(valores) {
    const token = solicitud.token;
    if (!token || obtenerSesion()?.token !== token) {
      throw new Error('Tu sesión cambió. Vuelve a iniciar sesión.');
    }

    const motivo = `${solicitud.servicio}: ${valores.motivo.trim()}`;
    if (motivo.length > 500) throw new Error('El servicio y el motivo juntos deben tener como máximo 500 caracteres.');

    try {
      const cita = await crearCitaApi({
        mascota: valores.mascota.trim(),
        fechaHora: valores.fechaHora,
        motivo,
      }, token);
      if (obtenerSesion()?.token !== token) return;
      setConfirmacion({ id: cita.id, clienteId: cita.clienteId, servicio: solicitud.servicio });
      setSolicitud(null);
    } catch (fallo) {
      throw new Error(mensajeErrorCita(fallo));
    }
  }

  const categorias = [...new Set(servicios.map((servicio) => servicio.categoria).filter(Boolean))].sort();
  const especies = [...new Set(servicios.flatMap((servicio) => servicio.especies || []))].sort();
  const serviciosVisibles = servicios.filter((servicio) => {
    const texto = `${servicio.nombre} ${servicio.codigo}`.toLocaleLowerCase();
    return texto.includes(busqueda.trim().toLocaleLowerCase())
      && (!categoria || servicio.categoria === categoria)
      && (!especie || (servicio.especies || []).includes(especie));
  });

  function formatearDuracion(minutos) {
    if (minutos < 60) return `${minutos} minutos`;
    const horas = Math.floor(minutos / 60);
    const minutosRestantes = minutos % 60;
    const textoHoras = `${horas} ${horas === 1 ? 'hora' : 'horas'}`;
    return minutosRestantes === 0 ? textoHoras : `${textoHoras} y ${minutosRestantes} minutos`;
  }

  async function abrirDetalle(id) {
    detallePeticion.current.controller?.abort();
    const controller = new AbortController();
    const peticionId = detallePeticion.current.id + 1;
    detallePeticion.current = { id: peticionId, controller };
    setDetalleAbierto(true);
    setCargandoDetalle(true);
    setErrorDetalle('');
    setDetalle(null);
    try {
      const servicio = await obtenerServicio(id, controller.signal);
      if (detallePeticion.current.id === peticionId && !controller.signal.aborted) setDetalle(servicio);
    } catch (fallo) {
      if (!controller.signal.aborted && detallePeticion.current.id === peticionId) {
        setErrorDetalle(fallo.response?.data?.mensaje || 'No se pudo cargar el detalle del servicio.');
      }
    } finally {
      if (detallePeticion.current.id === peticionId) setCargandoDetalle(false);
    }
  }

  function cerrarDetalle() {
    detallePeticion.current.controller?.abort();
    detallePeticion.current = { id: detallePeticion.current.id + 1, controller: null };
    setDetalleAbierto(false);
    setCargandoDetalle(false);
    setDetalle(null);
    setErrorDetalle('');
  }

  function restablecerFiltros() {
    setBusqueda('');
    setCategoria('');
    setEspecie('');
  }

  return (
    <PlantillaPublica>
      <div className="mb-5 text-center">
        <span className="badge rounded-pill bg-success-subtle text-success border px-3 py-2 mb-3">
          Servicios veterinarios
        </span>
        <h1 className="display-5 fw-bold text-success-emphasis">
          Atención integral para tu mascota
        </h1>
      </div>

      {clienteId && confirmacion && String(confirmacion.clienteId) === clienteId && (
        <div className="alert alert-success mb-4" role="alert">
          <p className="mb-2">Solicitud de cita registrada para «{confirmacion.servicio}».</p>
          <Link to={`/historial-citas/${confirmacion.id}`} className="alert-link">
            Ver comprobante
          </Link>
        </div>
      )}

      {!cliente && (
        <div className="alert alert-info">
          Para reservar un servicio, <Link to="/iniciar-sesion" className="alert-link">inicia sesión con una cuenta de cliente</Link>.
        </div>
      )}

      <div className="row g-3 mb-4" aria-label="Filtros del catálogo">
        <div className="col-12 col-md-4">
          <label className="form-label" htmlFor="buscar-servicio">Buscar por nombre o código</label>
          <input id="buscar-servicio" className="form-control" value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} />
        </div>
        <div className="col-12 col-md-3">
          <label className="form-label" htmlFor="filtro-categoria">Categoría</label>
          <select id="filtro-categoria" className="form-select" value={categoria} onChange={(evento) => setCategoria(evento.target.value)}>
            <option value="">Todas</option>
            {categorias.map((valor) => <option key={valor} value={valor}>{valor}</option>)}
          </select>
        </div>
        <div className="col-12 col-md-3">
          <label className="form-label" htmlFor="filtro-especie">Especie</label>
          <select id="filtro-especie" className="form-select" value={especie} onChange={(evento) => setEspecie(evento.target.value)}>
            <option value="">Todas</option>
            {especies.map((valor) => <option key={valor} value={valor}>{valor}</option>)}
          </select>
        </div>
        <div className="col-12 col-md-2 d-flex align-items-end">
          <button type="button" className="btn btn-outline-secondary w-100" onClick={restablecerFiltros}>
            Restablecer filtros
          </button>
        </div>
      </div>

      {cargando && <div role="status" className="alert alert-info">Cargando catálogo de servicios…</div>}
      {!cargando && error && (
        <div role="alert" className="alert alert-danger d-flex justify-content-between align-items-center">
          <span>{error}</span>
          <button type="button" className="btn btn-outline-danger" onClick={() => setIntento((valor) => valor + 1)}>Reintentar</button>
        </div>
      )}
      {!cargando && !error && servicios.length === 0 && <div className="alert alert-info">No hay servicios disponibles.</div>}
      {!cargando && !error && servicios.length > 0 && serviciosVisibles.length === 0 && <div className="alert alert-info">No encontramos servicios con esos criterios.</div>}

      <div className="row g-4">
        {!cargando && !error && serviciosVisibles.map(function (servicio) {
          return (
            <div key={servicio.id} className="col-12 col-md-6">
              <TarjetaServicio
                titulo={servicio.nombre}
                descripcion={servicio.observaciones || 'Servicio veterinario especializado.'}
                subtitulo={`${servicio.categoria} · ${servicio.codigo}`}
                icono="bi bi-heart-pulse"
                detalles={[{ etiqueta: 'Especies', valor: (servicio.especies || []).join(', ') }, { etiqueta: 'Duración', valor: formatearDuracion(servicio.duracionMinutos) }]}
                precio={formatearPrecio(servicio.precio)}
                onDetalle={() => abrirDetalle(servicio.id)}
                textoBoton="Reservar servicio"
                onAccion={cliente ? () => abrirModalParaServicio(servicio.nombre) : undefined}
              />
            </div>
          );
        })}
      </div>

      <ModalComun show={detalleAbierto} onHide={cerrarDetalle} titulo={detalle?.nombre || 'Detalle del servicio'}>
        {cargandoDetalle && <p role="status">Cargando detalle…</p>}
        {errorDetalle && <p role="alert" className="text-danger">{errorDetalle}</p>}
        {detalle && <div>
          <p><strong>Código:</strong> {detalle.codigo}</p>
          <p><strong>Categoría:</strong> {detalle.categoria}</p>
          <p><strong>Especies:</strong> {(detalle.especies || []).join(', ')}</p>
          <p><strong>Precio:</strong> {formatearPrecio(detalle.precio)}</p>
          <p><strong>Duración:</strong> {formatearDuracion(detalle.duracionMinutos)}</p>
          <p><strong>Observaciones:</strong> {detalle.observaciones || 'Sin observaciones.'}</p>
        </div>}
      </ModalComun>

      {solicitud && solicitud.clienteId === clienteId && (
        <FormularioCita
          show
          onHide={() => setSolicitud(null)}
          titulo={`${datosFormularioCita.titulo}: ${solicitud.servicio}`}
          campos={datosFormularioCita.campos}
          textoBoton={datosFormularioCita.textoBoton}
          varianteBoton={datosFormularioCita.varianteBoton}
          onEnviar={manejarEnvioCita}
        />
      )}
    </PlantillaPublica>
  );
}

export default PaginaServicios;
