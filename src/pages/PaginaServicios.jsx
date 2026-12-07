import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PlantillaPublica from "../components/templates/PlantillaPublica";
import TarjetaServicio from "../components/molecules/TarjetaServicio";
import ModalComun from "../components/molecules/ModalComun";
import { listarServicios, obtenerServicio } from "../services/servicioService";
import { useClienteCitas } from "../hooks/useClienteCitas";
import { useTituloPagina } from "../hooks/useTituloPagina";
import { formatearPrecio } from "../utils/formatoPrecio";

export default function PaginaServicios() {
  useTituloPagina("Servicios");
  const cliente = useClienteCitas();
  const navigate = useNavigate();
  const [servicios, setServicios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState("");
  const [especie, setEspecie] = useState("");
  const [detalle, setDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState("");
  const [detalleAbierto, setDetalleAbierto] = useState(false);
  const detallePeticion = useRef({ id: 0, controller: null });

  useEffect(() => {
    const controller = new AbortController();
    setCargando(true); setError("");
    listarServicios(controller.signal)
      .then((datos) => { if (!controller.signal.aborted) setServicios(datos.filter((servicio) => servicio.activo !== false)); })
      .catch((fallo) => { if (!controller.signal.aborted) setError(fallo.response?.data?.mensaje || "No se pudo cargar el catálogo de servicios."); })
      .finally(() => { if (!controller.signal.aborted) setCargando(false); });
    return () => controller.abort();
  }, [intento]);

  useEffect(() => () => detallePeticion.current.controller?.abort(), []);

  async function abrirDetalle(id) {
    detallePeticion.current.controller?.abort();
    const controller = new AbortController();
    const peticionId = detallePeticion.current.id + 1;
    detallePeticion.current = { id: peticionId, controller };
    setDetalleAbierto(true); setCargandoDetalle(true); setErrorDetalle(""); setDetalle(null);
    try {
      const servicio = await obtenerServicio(id, controller.signal);
      if (!controller.signal.aborted && detallePeticion.current.id === peticionId) setDetalle(servicio);
    } catch (fallo) {
      if (!controller.signal.aborted && detallePeticion.current.id === peticionId) setErrorDetalle(fallo.response?.data?.mensaje || "No se pudo cargar el detalle del servicio.");
    } finally { if (detallePeticion.current.id === peticionId) setCargandoDetalle(false); }
  }

  function cerrarDetalle() {
    detallePeticion.current.controller?.abort();
    detallePeticion.current = { id: detallePeticion.current.id + 1, controller: null };
    setDetalleAbierto(false); setCargandoDetalle(false); setDetalle(null); setErrorDetalle("");
  }

  const categorias = [...new Set(servicios.map((servicio) => servicio.categoria).filter(Boolean))].sort();
  const especies = [...new Set(servicios.flatMap((servicio) => servicio.especies || []))].sort();
  const visibles = servicios.filter((servicio) => {
    const texto = `${servicio.nombre} ${servicio.codigo}`.toLocaleLowerCase();
    return texto.includes(busqueda.trim().toLocaleLowerCase()) && (!categoria || servicio.categoria === categoria) && (!especie || (servicio.especies || []).includes(especie));
  });
  function duracion(minutos) {
    if (minutos < 60) return `${minutos} minutos`;
    const horas = Math.floor(minutos / 60); const resto = minutos % 60;
    return resto ? `${horas} ${horas === 1 ? "hora" : "horas"} y ${resto} minutos` : `${horas} ${horas === 1 ? "hora" : "horas"}`;
  }

  return <PlantillaPublica><div className="mb-5 text-center"><span className="badge rounded-pill bg-success-subtle text-success border px-3 py-2 mb-3">Servicios veterinarios</span><h1 className="display-5 fw-bold text-success-emphasis">Atención integral para tu mascota</h1></div>{!cliente && <div className="alert alert-info">Para reservar un servicio, <Link to="/iniciar-sesion" className="alert-link">inicia sesión con una cuenta de cliente</Link>.</div>}<div className="row g-3 mb-4" aria-label="Filtros del catálogo"><div className="col-12 col-md-4"><label className="form-label" htmlFor="buscar-servicio">Buscar por nombre o código</label><input id="buscar-servicio" className="form-control" value={busqueda} onChange={(event) => setBusqueda(event.target.value)} /></div><div className="col-12 col-md-3"><label className="form-label" htmlFor="filtro-categoria">Categoría</label><select id="filtro-categoria" className="form-select" value={categoria} onChange={(event) => setCategoria(event.target.value)}><option value="">Todas</option>{categorias.map((valor) => <option key={valor} value={valor}>{valor}</option>)}</select></div><div className="col-12 col-md-3"><label className="form-label" htmlFor="filtro-especie">Especie</label><select id="filtro-especie" className="form-select" value={especie} onChange={(event) => setEspecie(event.target.value)}><option value="">Todas</option>{especies.map((valor) => <option key={valor} value={valor}>{valor}</option>)}</select></div><div className="col-12 col-md-2 d-flex align-items-end"><button type="button" className="btn btn-outline-secondary w-100" onClick={() => { setBusqueda(""); setCategoria(""); setEspecie(""); }}>Restablecer filtros</button></div></div>{cargando && <div role="status" className="alert alert-info">Cargando catálogo de servicios…</div>}{!cargando && error && <div role="alert" className="alert alert-danger d-flex justify-content-between align-items-center"><span>{error}</span><button type="button" className="btn btn-outline-danger" onClick={() => setIntento((valor) => valor + 1)}>Reintentar</button></div>}{!cargando && !error && servicios.length === 0 && <div className="alert alert-info">No hay servicios disponibles.</div>}{!cargando && !error && servicios.length > 0 && visibles.length === 0 && <div className="alert alert-info">No encontramos servicios con esos criterios.</div>}<div className="row g-4">{!cargando && !error && visibles.map((servicio) => <div key={servicio.id} className="col-12 col-md-6"><TarjetaServicio titulo={servicio.nombre} descripcion={servicio.observaciones || "Servicio veterinario especializado."} subtitulo={`${servicio.categoria} · ${servicio.codigo}`} icono="bi bi-heart-pulse" detalles={[{ etiqueta: "Especies", valor: (servicio.especies || []).join(", ") }, { etiqueta: "Duración", valor: duracion(servicio.duracionMinutos) }]} precio={formatearPrecio(servicio.precio)} onDetalle={() => abrirDetalle(servicio.id)} textoBoton={servicio.requiereCoordinacion ? "Coordinar con recepción" : "Reservar servicio"} onAccion={() => servicio.requiereCoordinacion ? navigate("/contacto") : navigate(`/reservar-cita?servicioId=${encodeURIComponent(servicio.id)}`)} /></div>)}</div><ModalComun show={detalleAbierto} onHide={cerrarDetalle} titulo={detalle?.nombre || "Detalle del servicio"}>{cargandoDetalle && <p role="status">Cargando detalle…</p>}{errorDetalle && <p role="alert" className="text-danger">{errorDetalle}</p>}{detalle && <div><p><strong>Código:</strong> {detalle.codigo}</p><p><strong>Categoría:</strong> {detalle.categoria}</p><p><strong>Especies:</strong> {(detalle.especies || []).join(", ")}</p><p><strong>Precio:</strong> {formatearPrecio(detalle.precio)}</p><p><strong>Duración:</strong> {duracion(detalle.duracionMinutos)}</p><p><strong>Observaciones:</strong> {detalle.observaciones || "Sin observaciones."}</p>{detalle.requiereCoordinacion && <p className="alert alert-warning">Este servicio requiere coordinación con recepción.</p>}</div>}</ModalComun></PlantillaPublica>;
}
