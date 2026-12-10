import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarAvisosVacunacion } from "../../services/historialClinicoService";

const ESTADOS = {
  VENCIDA: { texto: "Vencida", clase: "text-bg-danger" },
  VENCE_HOY: { texto: "Vence hoy", clase: "text-bg-danger" },
  PROXIMA: { texto: "Próxima", clase: "text-bg-warning" },
  PROGRAMADA: { texto: "Programada", clase: "text-bg-success" },
};

function fechaLocal(valor) {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return "No registrada";
  const [anio, mes, dia] = valor.split("-");
  return `${dia}/${mes}/${anio}`;
}

function mensajeError(error) {
  if (error?.response?.status === 401) return "La sesión expiró. Inicia sesión nuevamente.";
  if (error?.response?.status === 403) return "No tienes permiso para consultar los avisos.";
  if (error?.response?.status === 503) return "Los avisos están temporalmente indisponibles.";
  return "No se pudieron cargar los avisos de vacunación. Comprueba la conexión e inténtalo de nuevo.";
}

export default function AvisosVacunacion({ token, personal = false }) {
  const [avisos, setAvisos] = useState(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [filtro, setFiltro] = useState("TODOS");
  const [busqueda, setBusqueda] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    listarAvisosVacunacion(token, controller.signal)
      .then((datos) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(datos)) throw new Error("Respuesta de avisos inválida");
        setAvisos(datos);
      })
      .catch((fallo) => {
        if (!controller.signal.aborted) setError(mensajeError(fallo));
      });
    return () => controller.abort();
  }, [token, intento]);

  if (!token) return null;

  const resumen = Object.fromEntries(Object.keys(ESTADOS).map((estado) => [estado, avisos?.filter((aviso) => aviso.estado === estado).length ?? 0]));
  const desconocidos = avisos?.filter((aviso) => !Object.hasOwn(ESTADOS, aviso.estado)).length ?? 0;
  const textoBusqueda = busqueda.trim().toLocaleLowerCase();
  const visibles = avisos?.filter((aviso) => (
    (filtro === "TODOS" || (filtro === "OTROS" ? !Object.hasOwn(ESTADOS, aviso.estado) : aviso.estado === filtro))
    && (!personal || !textoBusqueda || [aviso.nombreMascota, aviso.nombreVacuna].some((valor) => String(valor ?? "").toLocaleLowerCase().includes(textoBusqueda)))
  )) ?? [];

  return (
    <section aria-labelledby="titulo-avisos-vacunacion">
      <h1 id="titulo-avisos-vacunacion" className="fw-bold mb-2">Avisos de vacunación</h1>
      <p className="text-muted">Próximas dosis registradas para pacientes activos. Los plazos y estados provienen del sistema clínico.</p>
      {avisos === null && !error && <p role="status">Cargando avisos de vacunación…</p>}
      {error && <div className="alert alert-danger" role="alert"><p>{error}</p><button type="button" className="btn btn-outline-danger" onClick={() => { setAvisos(null); setError(""); setIntento((actual) => actual + 1); }}>Reintentar</button></div>}
      {avisos && !error && <>
        <div className="row g-2 mb-4" role="group" aria-label="Resumen de avisos">
          {Object.entries(ESTADOS).map(([estado, { texto }]) => <div className="col-6 col-lg-3" key={estado}><div className="card h-100"><div className="card-body py-3"><span className="small text-muted">{texto}</span><div className="h4 mb-0">{resumen[estado]}</div></div></div></div>)}
          {desconocidos > 0 && <div className="col-6 col-lg-3"><div className="card h-100"><div className="card-body py-3"><span className="small text-muted">Otros estados</span><div className="h4 mb-0">{desconocidos}</div></div></div></div>}
        </div>
        <div className="row g-3 mb-4">
          <div className="col-sm-6"><label className="form-label" htmlFor="filtro-avisos">Filtrar por estado</label><select id="filtro-avisos" className="form-select" value={filtro} onChange={(event) => setFiltro(event.target.value)}><option value="TODOS">Todos</option>{Object.entries(ESTADOS).map(([estado, { texto }]) => <option key={estado} value={estado}>{texto}</option>)}{desconocidos > 0 && <option value="OTROS">Otros estados</option>}</select></div>
          {personal && <div className="col-sm-6"><label className="form-label" htmlFor="buscar-avisos">Buscar mascota o vacuna</label><input id="buscar-avisos" className="form-control" value={busqueda} onChange={(event) => setBusqueda(event.target.value)} /></div>}
        </div>
        {avisos.length === 0 ? <p role="status" className="alert alert-info">No hay avisos de vacunación disponibles.</p> : visibles.length === 0 ? <p role="status" className="alert alert-info">No hay avisos que coincidan con el filtro.</p> : <ul className="list-unstyled row g-3">{visibles.map((aviso) => {
          const estado = ESTADOS[aviso.estado];
          const destino = personal ? `/admin/historial-clinico?mascotaId=${encodeURIComponent(aviso.mascotaId)}` : `/mis-mascotas/${encodeURIComponent(aviso.mascotaId)}/historial`;
          return <li className="col-12 col-lg-6" key={`${aviso.mascotaId}-${aviso.vacunaId}`}><article className="card h-100 shadow-sm border-0"><div className="card-body"><div className="d-flex justify-content-between align-items-start gap-2"><div><h2 className="h5 mb-1">{aviso.nombreMascota}</h2><p className="mb-2">{aviso.nombreVacuna}</p></div><span className={`badge ${estado?.clase ?? "text-bg-secondary"}`}>{estado?.texto ?? `Estado no reconocido: ${aviso.estado ?? "sin estado"}`}</span></div><dl className="row mb-2"><dt className="col-6">Próxima dosis</dt><dd className="col-6">{fechaLocal(aviso.proximaDosis)}</dd><dt className="col-6">Días restantes</dt><dd className="col-6">{aviso.diasRestantes}</dd></dl><Link to={destino} className="btn btn-sm btn-outline-success">{personal ? `Ver paciente ${aviso.nombreMascota}` : `Ver historial de ${aviso.nombreMascota}`}</Link></div></article></li>;
        })}</ul>}
      </>}
    </section>
  );
}
