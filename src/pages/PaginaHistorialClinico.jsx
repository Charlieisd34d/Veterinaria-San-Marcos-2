import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PlantillaPublica from "../components/templates/PlantillaPublica";
import { obtenerMascota } from "../services/mascotaService";
import {
  listarHistorialClinico,
  listarVacunasMascota,
  obtenerAtencionClinica,
} from "../services/historialClinicoService";
import { useSesion } from "../hooks/useSesion";
import { useTituloPagina } from "../hooks/useTituloPagina";

function mensajeApi(fallo, porDefecto) {
  if (fallo.response?.status === 404) return "La mascota no existe o no está disponible para tu cuenta.";
  if (fallo.response?.status === 403) return "No tienes permiso para consultar este historial.";
  return fallo.response?.data?.mensaje || porDefecto;
}

function formatearFecha(valor, incluirHora = false) {
  if (!valor) return "No registrada";
  const texto = String(valor).replace("T", " ");
  return incluirHora ? texto.slice(0, 16) : texto.slice(0, 10);
}

function mostrarCampo(valor, alternativo = "No registrado") {
  return valor == null || valor === "" ? alternativo : valor;
}

function EstadoVigencia({ vigente }) {
  return (
    <span className={`badge ${vigente ? "text-bg-success" : "text-bg-secondary"}`}>
      {vigente ? "Vigente" : "Anulado"}
    </span>
  );
}

function Medicamento({ medicamento }) {
  return (
    <li className={`list-group-item ${medicamento.vigente ? "" : "text-muted"}`}>
      <div className="d-flex justify-content-between align-items-start gap-2">
        <strong>{mostrarCampo(medicamento.nombreHistorico)}</strong>
        <EstadoVigencia vigente={medicamento.vigente} />
      </div>
      <dl className="row small mb-0 mt-2">
        <dt className="col-sm-4">Principio activo</dt>
        <dd className="col-sm-8">{mostrarCampo(medicamento.principioActivo)}</dd>
        <dt className="col-sm-4">Dosis</dt>
        <dd className="col-sm-8">{mostrarCampo(medicamento.dosis)}</dd>
        <dt className="col-sm-4">Frecuencia</dt>
        <dd className="col-sm-8">{mostrarCampo(medicamento.frecuencia)}</dd>
        <dt className="col-sm-4">Vía de administración</dt>
        <dd className="col-sm-8">{mostrarCampo(medicamento.viaAdministracion)}</dd>
        <dt className="col-sm-4">Duración</dt>
        <dd className="col-sm-8">{mostrarCampo(medicamento.duracion)}</dd>
        <dt className="col-sm-4">Indicaciones</dt>
        <dd className="col-sm-8">{mostrarCampo(medicamento.indicaciones)}</dd>
      </dl>
    </li>
  );
}

function Vacuna({ vacuna }) {
  return (
    <li className={`list-group-item ${vacuna.vigente ? "" : "text-muted"}`}>
      <div className="d-flex justify-content-between align-items-start gap-2">
        <strong>{mostrarCampo(vacuna.nombreHistorico)}</strong>
        <EstadoVigencia vigente={vacuna.vigente} />
      </div>
      <dl className="row small mb-0 mt-2">
        <dt className="col-sm-5">Código histórico</dt>
        <dd className="col-sm-7">{mostrarCampo(vacuna.codigoHistorico)}</dd>
        <dt className="col-sm-5">Fecha de administración</dt>
        <dd className="col-sm-7">{formatearFecha(vacuna.fechaAdministracion)}</dd>
        <dt className="col-sm-5">Próxima dosis</dt>
        <dd className="col-sm-7">{formatearFecha(vacuna.proximaDosis)}</dd>
        <dt className="col-sm-5">Vencimiento del producto</dt>
        <dd className="col-sm-7">{formatearFecha(vacuna.vencimientoProducto)}</dd>
        <dt className="col-sm-5">Lote</dt>
        <dd className="col-sm-7">{mostrarCampo(vacuna.lote)}</dd>
        <dt className="col-sm-5">Dosis</dt>
        <dd className="col-sm-7">{mostrarCampo(vacuna.dosis)}</dd>
        <dt className="col-sm-5">Observaciones</dt>
        <dd className="col-sm-7">{mostrarCampo(vacuna.observaciones)}</dd>
      </dl>
    </li>
  );
}

function ResumenAtencion({ atencion }) {
  return (
    <dl className="row mb-0">
      <dt className="col-sm-4">Fecha de atención</dt>
      <dd className="col-sm-8">{formatearFecha(atencion.fechaAtencion, true)}</dd>
      <dt className="col-sm-4">Motivo de consulta</dt>
      <dd className="col-sm-8">{mostrarCampo(atencion.motivoConsulta)}</dd>
      <dt className="col-sm-4">Diagnóstico</dt>
      <dd className="col-sm-8">{mostrarCampo(atencion.diagnostico)}</dd>
      <dt className="col-sm-4">Tratamiento</dt>
      <dd className="col-sm-8">{mostrarCampo(atencion.tratamiento)}</dd>
      <dt className="col-sm-4">Observaciones</dt>
      <dd className="col-sm-8">{mostrarCampo(atencion.observaciones)}</dd>
      <dt className="col-sm-4">Próximo control</dt>
      <dd className="col-sm-8">{formatearFecha(atencion.proximoControl)}</dd>
    </dl>
  );
}

function PaginaHistorialClinico() {
  const { id } = useParams();
  const navigate = useNavigate();
  const sesion = useSesion();
  const token = sesion?.token;
  const [mascota, setMascota] = useState(null);
  const [atenciones, setAtenciones] = useState([]);
  const [vacunas, setVacunas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [atencionAbierta, setAtencionAbierta] = useState(null);
  const [detalleAtencion, setDetalleAtencion] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState("");
  const peticionDetalle = useRef({ id: 0, controller: null });

  useTituloPagina(mascota ? `Historial clínico de ${mascota.nombre}` : "Historial clínico");

  useEffect(() => {
    const mascotaId = Number(id);
    peticionDetalle.current.controller?.abort();
    peticionDetalle.current = { id: peticionDetalle.current.id + 1, controller: null };
    if (!token || !/^[1-9]\d*$/.test(id) || !Number.isInteger(mascotaId)) {
      setCargando(false);
      setError("La mascota no existe o no está disponible para tu cuenta.");
      return undefined;
    }

    const controller = new AbortController();
    setCargando(true);
    setError("");
    setMascota(null);
    setAtenciones([]);
    setVacunas([]);
    setAtencionAbierta(null);
    setDetalleAtencion(null);
    Promise.all([
      obtenerMascota(mascotaId, token, controller.signal),
      listarHistorialClinico(mascotaId, token, controller.signal),
      listarVacunasMascota(mascotaId, token, controller.signal),
    ])
      .then(([datosMascota, historial, vacunasRegistradas]) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(historial) || !Array.isArray(vacunasRegistradas)) throw new Error("Respuesta clínica inválida.");
        if (!datosMascota || String(datosMascota.id) !== String(mascotaId)) throw new Error("Respuesta de mascota invÃ¡lida.");
        setMascota(datosMascota);
        setAtenciones([...historial].sort((a, b) => String(b.fechaAtencion || "").localeCompare(String(a.fechaAtencion || ""))));
        setVacunas(vacunasRegistradas);
      })
      .catch((fallo) => {
        if (!controller.signal.aborted) setError(mensajeApi(fallo, "No se pudo cargar el historial clínico."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargando(false);
      });
    return () => {
      controller.abort();
      peticionDetalle.current.controller?.abort();
    };
  }, [id, intento, token]);

  useEffect(() => () => peticionDetalle.current.controller?.abort(), []);

  const medicamentos = useMemo(
    () => atenciones.flatMap((atencion) => atencion.medicamentos || []).sort((a, b) => Number(b.vigente) - Number(a.vigente)),
    [atenciones],
  );

  const mascotaCargadaParaRuta = mascota && String(mascota.id) === String(id);

  async function abrirDetalle(atencion) {
    const siguiente = peticionDetalle.current.id + 1;
    peticionDetalle.current.controller?.abort();
    const controller = new AbortController();
    peticionDetalle.current = { id: siguiente, controller };
    setAtencionAbierta(atencion.id);
    setDetalleAtencion(null);
    setErrorDetalle("");
    setCargandoDetalle(true);
    try {
      const detalle = await obtenerAtencionClinica(atencion.id, token, controller.signal);
      if (controller.signal.aborted || peticionDetalle.current.id !== siguiente) return;
      if (String(detalle?.id) !== String(atencion.id) || String(detalle?.mascotaId) !== String(id)) {
        setErrorDetalle("El detalle clÃ­nico recibido no corresponde a esta atenciÃ³n.");
        return;
      }
      setDetalleAtencion(detalle);
    } catch (fallo) {
      if (!controller.signal.aborted && peticionDetalle.current.id === siguiente) setErrorDetalle(mensajeApi(fallo, "No se pudo cargar el detalle de la atención."));
    } finally {
      if (peticionDetalle.current.id === siguiente) setCargandoDetalle(false);
    }
  }

  function alternarAtencion(atencion) {
    if (atencionAbierta === atencion.id) {
      peticionDetalle.current.controller?.abort();
      setAtencionAbierta(null);
      setDetalleAtencion(null);
      setErrorDetalle("");
      return;
    }
    abrirDetalle(atencion);
  }

  return (
    <PlantillaPublica>
      <section aria-labelledby="titulo-historial-clinico">
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
          <div>
            <span className="badge rounded-pill bg-success-subtle text-success border px-3 py-2 mb-3">Cuidado personalizado</span>
            <h1 id="titulo-historial-clinico" className="fw-bold mb-2">Historial clínico</h1>
            {mascotaCargadaParaRuta && <p className="text-muted mb-0">{mascota.nombre} · {mascota.activo === false ? "Mascota inactiva" : "Mascota activa"}</p>}
          </div>
          <button type="button" className="btn btn-outline-success" onClick={() => navigate("/mis-mascotas")}>Volver a Mis mascotas</button>
        </div>

        {cargando && <p role="status">Cargando historial clínico…</p>}
        {!cargando && error && (
          <div className="alert alert-danger" role="alert">
            <p>{error}</p>
            <button type="button" className="btn btn-outline-danger" onClick={() => setIntento((valor) => valor + 1)}>Reintentar</button>
          </div>
        )}
        {!cargando && !error && mascotaCargadaParaRuta && (
          <>
            <section aria-labelledby="titulo-atenciones" className="mb-4">
              <h2 id="titulo-atenciones" className="h4">Atenciones clínicas</h2>
              {atenciones.length === 0 ? <p className="alert alert-info" role="status">No hay atenciones clínicas registradas.</p> : (
                <div className="d-flex flex-column gap-3">
                  {atenciones.map((atencion) => (
                    <article className="card border-0 shadow-sm" key={atencion.id}>
                      <div className="card-body">
                        <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap">
                          <div>
                            <h3 className="h5 mb-1">Atención del {formatearFecha(atencion.fechaAtencion)}</h3>
                            <p className="text-muted mb-0">{mostrarCampo(atencion.motivoConsulta, "Motivo no registrado")}</p>
                          </div>
                          <button type="button" className="btn btn-outline-success" aria-expanded={atencionAbierta === atencion.id} onClick={() => alternarAtencion(atencion)}>
                            {atencionAbierta === atencion.id ? "Ocultar detalle" : "Ver detalle clínico"}
                          </button>
                        </div>
                        {atencionAbierta === atencion.id && (
                          <div className="border-top mt-3 pt-3">
                            {cargandoDetalle && <p role="status">Cargando detalle de la atención…</p>}
                            {errorDetalle && <p className="alert alert-danger" role="alert">{errorDetalle}</p>}
                            {detalleAtencion && <ResumenAtencion atencion={detalleAtencion} />}
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section aria-labelledby="titulo-medicamentos" className="mb-4">
              <h2 id="titulo-medicamentos" className="h4">Medicamentos indicados</h2>
              {medicamentos.length === 0 ? <p className="alert alert-info" role="status">No hay medicamentos registrados.</p> : <ul className="list-group shadow-sm"><>{medicamentos.map((medicamento) => <Medicamento medicamento={medicamento} key={medicamento.id} />)}</></ul>}
            </section>

            <section aria-labelledby="titulo-vacunas" className="mb-4">
              <h2 id="titulo-vacunas" className="h4">Vacunas administradas</h2>
              {vacunas.length === 0 ? <p className="alert alert-info" role="status">No hay vacunas registradas.</p> : <ul className="list-group shadow-sm"><>{[...vacunas].sort((a, b) => String(b.fechaAdministracion || "").localeCompare(String(a.fechaAdministracion || ""))).map((vacuna) => <Vacuna vacuna={vacuna} key={vacuna.id} />)}</></ul>}
            </section>
          </>
        )}
      </section>
    </PlantillaPublica>
  );
}

export default PaginaHistorialClinico;
