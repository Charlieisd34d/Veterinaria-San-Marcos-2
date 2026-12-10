import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { listarMascotas } from "../services/mascotaService";
import { listarCitasApi } from "../services/solicitudesApi";
import {
  agregarMedicamentoClinico,
  agregarVacunaClinica,
  anularMedicamentoClinico,
  anularVacunaClinica,
  actualizarAtencionClinica,
  corregirMedicamentoClinico,
  corregirVacunaClinica,
  crearAtencionClinica,
  listarHistorialClinico,
  listarVacunasMascota,
} from "../services/historialClinicoService";
import { useSesion } from "../hooks/useSesion";
import { useTituloPagina } from "../hooks/useTituloPagina";

const vacioMedicamento = {
  nombreHistorico: "", principioActivo: "", dosis: "", frecuencia: "",
  viaAdministracion: "", duracion: "", indicaciones: "",
};
const vacioVacuna = {
  nombreHistorico: "", codigoHistorico: "", fechaAdministracion: "",
  proximaDosis: "", vencimientoProducto: "", lote: "", dosis: "", observaciones: "",
};

function mensajeApi(error, porDefecto) {
  const status = error?.response?.status;
  if (status === 400) return error.response.data?.mensaje || "Revisa los campos obligatorios y sus límites.";
  if (status === 401) return "La sesión expiró. Inicia sesión nuevamente.";
  if (status === 403) return "No tienes permiso para realizar esta operación.";
  if (status === 404) return "El registro ya no existe o no está disponible.";
  if (status === 409) return error.response.data?.mensaje || "Los datos cambiaron. Recarga antes de continuar.";
  if (status === 503) return "El servicio clínico está temporalmente indisponible.";
  return error.response?.data?.mensaje || porDefecto;
}

function fecha(valor, hora = false) {
  if (!valor) return "No registrada";
  return String(valor).replace("T", " ").slice(0, hora ? 16 : 10);
}

function mostrar(valor) {
  return valor == null || valor === "" ? "No registrado" : valor;
}

function Campo({ label, name, value, onChange, type = "text", required = false, maxLength, placeholder, idPrefijo = "clinico" }) {
  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={`${idPrefijo}-${name}`}>{label}{required && " *"}</label>
      <input
        id={`${idPrefijo}-${name}`}
        className="form-control"
        name={name}
        type={type}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        maxLength={maxLength}
        placeholder={placeholder}
      />
    </div>
  );
}

function Area({ label, name, value, onChange, required = false, maxLength, idPrefijo = "clinico" }) {
  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={`${idPrefijo}-${name}`}>{label}{required && " *"}</label>
      <textarea
        id={`${idPrefijo}-${name}`}
        className="form-control"
        name={name}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        maxLength={maxLength}
        rows="3"
      />
    </div>
  );
}

function datosAtencionInicial(atencion) {
  return {
    fechaAtencion: atencion?.fechaAtencion ? String(atencion.fechaAtencion).slice(0, 16) : "",
    motivoConsulta: atencion?.motivoConsulta || "",
    diagnostico: atencion?.diagnostico || "",
    tratamiento: atencion?.tratamiento || "",
    proximoControl: atencion?.proximoControl || "",
    observaciones: atencion?.observaciones || "",
  };
}

function payloadAtencion(datos, version) {
  const resultado = {
    ...(version !== undefined ? { version: version ?? 0 } : {}),
    fechaAtencion: datos.fechaAtencion.length === 16 ? `${datos.fechaAtencion}:00` : datos.fechaAtencion,
    motivoConsulta: datos.motivoConsulta.trim(),
    diagnostico: datos.diagnostico.trim(),
    tratamiento: datos.tratamiento.trim() || null,
    proximoControl: datos.proximoControl || null,
    observaciones: datos.observaciones.trim() || null,
  };
  if (version === undefined && datos.solicitudId) resultado.solicitudId = Number(datos.solicitudId);
  return resultado;
}

function FormularioAtencion({ inicial, solicitudes, version, onSubmit, enviando, boton = "Guardar atención", idPrefijo }) {
  const [datos, setDatos] = useState(() => datosAtencionInicial(inicial));
  const prefijo = idPrefijo || (version === undefined ? "clinico" : "clinico-editar");
  useEffect(() => setDatos(datosAtencionInicial(inicial)), [inicial]);
  const cambiar = (campo) => (valor) => setDatos((actual) => ({ ...actual, [campo]: valor }));

  return (
    <form onSubmit={(event) => { event.preventDefault(); onSubmit(payloadAtencion(datos, version)); }}>
      <div className="row">
        <div className="col-md-6"><Campo idPrefijo={prefijo} label="Fecha de atención" name="fechaAtencion" type="datetime-local" value={datos.fechaAtencion} onChange={cambiar("fechaAtencion")} required /></div>
        {version === undefined && (
          <div className="col-md-6 mb-3">
            <label className="form-label" htmlFor="clinico-solicitudId">Solicitud asociada</label>
            <select id="clinico-solicitudId" className="form-select" value={datos.solicitudId || ""} onChange={(event) => setDatos((actual) => ({ ...actual, solicitudId: event.target.value }))}>
              <option value="">Sin cita (atención directa)</option>
              {solicitudes.map((solicitud) => <option key={solicitud.id} value={solicitud.id}>{fecha(solicitud.fechaHora, true)} · {mostrar(solicitud.motivo)} · #{solicitud.id}</option>)}
            </select>
            <small className="text-muted">Solo se muestran solicitudes COMPLETADAS de esta mascota.</small>
          </div>
        )}
      </div>
      <div className="row">
        <div className="col-md-6"><Area idPrefijo={prefijo} label="Motivo de consulta" name="motivoConsulta" value={datos.motivoConsulta} onChange={cambiar("motivoConsulta")} required maxLength={500} /></div>
        <div className="col-md-6"><Area idPrefijo={prefijo} label="Diagnóstico" name="diagnostico" value={datos.diagnostico} onChange={cambiar("diagnostico")} required maxLength={4000} /></div>
        <div className="col-md-6"><Area idPrefijo={prefijo} label="Tratamiento (opcional)" name="tratamiento" value={datos.tratamiento} onChange={cambiar("tratamiento")} maxLength={4000} /></div>
        <div className="col-md-6"><Area idPrefijo={prefijo} label="Observaciones (opcional)" name="observaciones" value={datos.observaciones} onChange={cambiar("observaciones")} maxLength={4000} /></div>
        <div className="col-md-6"><Campo idPrefijo={prefijo} label="Próximo control (opcional)" name="proximoControl" type="date" value={datos.proximoControl} onChange={cambiar("proximoControl")} /></div>
      </div>
      <button className="btn btn-success" type="submit" disabled={enviando}>{enviando ? "Guardando..." : boton}</button>
    </form>
  );
}

function FormularioMedicamento({ inicial = vacioMedicamento, onSubmit, enviando, boton = "Agregar medicamento" }) {
  const [datos, setDatos] = useState(inicial);
  const prefijo = useId();
  const cambiar = (campo) => (valor) => setDatos((actual) => ({ ...actual, [campo]: valor }));
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSubmit({ ...datos, nombreHistorico: datos.nombreHistorico.trim() }); }}>
      <div className="row">
        <div className="col-md-6"><Campo idPrefijo={prefijo} label="Nombre histórico" name="nombreHistorico" value={datos.nombreHistorico} onChange={cambiar("nombreHistorico")} required maxLength={200} /></div>
        <div className="col-md-6"><Campo idPrefijo={prefijo} label="Principio activo" name="principioActivo" value={datos.principioActivo} onChange={cambiar("principioActivo")} maxLength={200} /></div>
        <div className="col-md-4"><Campo idPrefijo={prefijo} label="Dosis" name="dosis" value={datos.dosis} onChange={cambiar("dosis")} maxLength={100} /></div>
        <div className="col-md-4"><Campo idPrefijo={prefijo} label="Frecuencia" name="frecuencia" value={datos.frecuencia} onChange={cambiar("frecuencia")} maxLength={100} /></div>
        <div className="col-md-4"><Campo idPrefijo={prefijo} label="Vía" name="viaAdministracion" value={datos.viaAdministracion} onChange={cambiar("viaAdministracion")} maxLength={100} /></div>
        <div className="col-md-6"><Campo idPrefijo={prefijo} label="Duración" name="duracion" value={datos.duracion} onChange={cambiar("duracion")} maxLength={100} /></div>
        <div className="col-md-6"><Area idPrefijo={prefijo} label="Indicaciones" name="indicaciones" value={datos.indicaciones} onChange={cambiar("indicaciones")} maxLength={4000} /></div>
      </div>
      <button className="btn btn-outline-success" type="submit" disabled={enviando}>{enviando ? "Guardando..." : boton}</button>
    </form>
  );
}

function FormularioVacuna({ inicial = vacioVacuna, onSubmit, enviando, boton = "Agregar vacuna" }) {
  const [datos, setDatos] = useState(inicial);
  const prefijo = useId();
  const cambiar = (campo) => (valor) => setDatos((actual) => ({ ...actual, [campo]: valor }));
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSubmit({ ...datos, nombreHistorico: datos.nombreHistorico.trim() }); }}>
      <div className="row">
        <div className="col-md-6"><Campo idPrefijo={prefijo} label="Nombre histórico" name="nombreHistorico" value={datos.nombreHistorico} onChange={cambiar("nombreHistorico")} required maxLength={200} /></div>
        <div className="col-md-6"><Campo idPrefijo={prefijo} label="Código histórico" name="codigoHistorico" value={datos.codigoHistorico} onChange={cambiar("codigoHistorico")} maxLength={100} /></div>
        <div className="col-md-4"><Campo idPrefijo={prefijo} label="Fecha de administración" name="fechaAdministracion" type="date" value={datos.fechaAdministracion} onChange={cambiar("fechaAdministracion")} required /></div>
        <div className="col-md-4"><Campo idPrefijo={prefijo} label="Próxima dosis" name="proximaDosis" type="date" value={datos.proximaDosis} onChange={cambiar("proximaDosis")} /></div>
        <div className="col-md-4"><Campo idPrefijo={prefijo} label="Vencimiento del producto" name="vencimientoProducto" type="date" value={datos.vencimientoProducto} onChange={cambiar("vencimientoProducto")} /></div>
        <div className="col-md-6"><Campo idPrefijo={prefijo} label="Lote" name="lote" value={datos.lote} onChange={cambiar("lote")} maxLength={100} /></div>
        <div className="col-md-6"><Campo idPrefijo={prefijo} label="Dosis" name="dosis" value={datos.dosis} onChange={cambiar("dosis")} maxLength={100} /></div>
        <div className="col-12"><Area idPrefijo={prefijo} label="Observaciones" name="observaciones" value={datos.observaciones} onChange={cambiar("observaciones")} maxLength={4000} /></div>
      </div>
      <button className="btn btn-outline-success" type="submit" disabled={enviando}>{enviando ? "Guardando..." : boton}</button>
    </form>
  );
}

function LineaClinica({ linea, tipo, atencionId, onAnular, onCorregir, enviando, reemplazoId = linea.reemplazoId }) {
  const [modo, setModo] = useState("");
  const [motivo, setMotivo] = useState("");
  const [confirmado, setConfirmado] = useState(false);
  const esMedicamento = tipo === "medicamento";
  const datos = esMedicamento ? {
    nombreHistorico: linea.nombreHistorico || "", principioActivo: linea.principioActivo || "", dosis: linea.dosis || "",
    frecuencia: linea.frecuencia || "", viaAdministracion: linea.viaAdministracion || "", duracion: linea.duracion || "", indicaciones: linea.indicaciones || "",
  } : {
    nombreHistorico: linea.nombreHistorico || "", codigoHistorico: linea.codigoHistorico || "", fechaAdministracion: linea.fechaAdministracion || "",
    proximaDosis: linea.proximaDosis || "", vencimientoProducto: linea.vencimientoProducto || "", lote: linea.lote || "", dosis: linea.dosis || "", observaciones: linea.observaciones || "",
  };
  function cerrar() { setModo(""); setMotivo(""); setConfirmado(false); }
  function enviarAnulacion(event) {
    event.preventDefault();
    onAnular(atencionId, linea.id, { version: linea.version ?? 0, motivoAnulacion: motivo.trim() });
    cerrar();
  }
  function enviarCorreccion(reemplazo) {
    onCorregir(atencionId, linea.id, { version: linea.version ?? 0, motivoAnulacion: motivo.trim(), reemplazo });
    cerrar();
  }
  return (
    <li className={`list-group-item ${linea.vigente ? "" : "gestion-clinica-anulado text-muted"}`}>
      <div className="d-flex justify-content-between gap-2 flex-wrap">
        <strong>{mostrar(linea.nombreHistorico)}</strong>
        <span className={`badge ${linea.vigente ? "text-bg-success" : "text-bg-secondary"}`}>{linea.vigente ? "Vigente" : "Anulado"}</span>
      </div>
      <div className="small mt-2">{esMedicamento ? `${mostrar(linea.dosis)} · ${mostrar(linea.frecuencia)} · ${mostrar(linea.viaAdministracion)}` : `${fecha(linea.fechaAdministracion)} · próxima dosis: ${fecha(linea.proximaDosis)}`}</div>
      {!linea.vigente && <div className="small mt-2"><strong>Motivo de anulación:</strong> {mostrar(linea.motivoAnulacion)}{reemplazoId && <> · <strong>Reemplazo:</strong> #{reemplazoId}</>}</div>}
      {linea.vigente && linea.referenciaOriginalId && <div className="small mt-2"><strong>Corrección de:</strong> registro original #{linea.referenciaOriginalId}</div>}
      {linea.vigente && !modo && <div className="d-flex gap-2 mt-3"><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setModo("anular")} disabled={enviando}>Anular</button><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setModo("corregir")} disabled={enviando}>Corregir</button></div>}
      {modo && (
        <div className="border-top mt-3 pt-3">
          <Area label={modo === "anular" ? "Motivo de anulación" : "Motivo de corrección"} name={`motivo-${linea.id}`} value={motivo} onChange={setMotivo} required maxLength={500} />
          <div className="form-check mb-3"><input className="form-check-input" id={`confirmar-${tipo}-${linea.id}`} type="checkbox" checked={confirmado} onChange={(event) => setConfirmado(event.target.checked)} required /><label className="form-check-label" htmlFor={`confirmar-${tipo}-${linea.id}`}>Confirmo que deseo conservar el registro original y registrar esta trazabilidad.</label></div>
          {modo === "corregir" && (esMedicamento ? <FormularioMedicamento inicial={datos} onSubmit={(reemplazo) => { if (confirmado && motivo.trim()) enviarCorreccion(reemplazo); }} enviando={enviando} boton="Confirmar corrección" /> : <FormularioVacuna inicial={datos} onSubmit={(reemplazo) => { if (confirmado && motivo.trim()) enviarCorreccion(reemplazo); }} enviando={enviando} boton="Confirmar corrección" />)}
          {modo === "anular" && <form onSubmit={enviarAnulacion}><button type="submit" className="btn btn-danger" disabled={enviando || !confirmado || !motivo.trim()}>Confirmar anulación</button></form>}
          <button type="button" className="btn btn-link" onClick={cerrar} disabled={enviando}>Cancelar</button>
        </div>
      )}
  </li>
  );
}

function ResumenAtencion({ atencion }) {
  return <dl className="row gestion-clinica-detalle mb-0"><dt className="col-sm-4">Fecha de atención</dt><dd className="col-sm-8">{fecha(atencion.fechaAtencion, true)}</dd><dt className="col-sm-4">Motivo de consulta</dt><dd className="col-sm-8">{mostrar(atencion.motivoConsulta)}</dd><dt className="col-sm-4">Diagnóstico</dt><dd className="col-sm-8">{mostrar(atencion.diagnostico)}</dd><dt className="col-sm-4">Tratamiento</dt><dd className="col-sm-8">{mostrar(atencion.tratamiento)}</dd><dt className="col-sm-4">Observaciones</dt><dd className="col-sm-8">{mostrar(atencion.observaciones)}</dd><dt className="col-sm-4">Próximo control</dt><dd className="col-sm-8">{fecha(atencion.proximoControl)}</dd><dt className="col-sm-4">Versión del servidor</dt><dd className="col-sm-8">{atencion.version ?? 0}</dd></dl>;
}

function PaginaGestionClinica() {
  const [parametros] = useSearchParams();
  const pacienteEnlace = parametros.get("mascotaId");
  const sesion = useSesion();
  const token = sesion?.token;
  const [mascotas, setMascotas] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [solicitudesError, setSolicitudesError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [mascota, setMascota] = useState(null);
  const [atenciones, setAtenciones] = useState([]);
  const [vacunas, setVacunas] = useState([]);
  const [cargandoMascotas, setCargandoMascotas] = useState(true);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [error, setError] = useState("");
  const [conflicto, setConflicto] = useState(false);
  const [intento, setIntento] = useState(0);
  const [atencionAdministrada, setAtencionAdministrada] = useState(null);
  const [editarAtencion, setEditarAtencion] = useState(false);
  const [busy, setBusy] = useState("");
  const controlHistorial = useRef(null);
  const controlMascotas = useRef(null);
  const mascotaActual = useRef(null);

  useTituloPagina("Gestión clínica");

  const cargarLista = useCallback(async () => {
    controlMascotas.current?.abort();
    const controller = new AbortController();
    controlMascotas.current = controller;
    setCargandoMascotas(true);
    setError("");
    try {
      const resultadosApi = await Promise.allSettled([listarMascotas(token, controller.signal, false), listarCitasApi(token, controller.signal)]);
      if (resultadosApi[0].status === "rejected") throw resultadosApi[0].reason;
      if (!Array.isArray(resultadosApi[0].value)) throw new Error("Respuesta de pacientes inválida.");
      setMascotas(resultadosApi[0].value);
      if (resultadosApi[1].status === "fulfilled" && Array.isArray(resultadosApi[1].value)) {
        setSolicitudes(resultadosApi[1].value);
        setSolicitudesError("");
      } else {
        setSolicitudes([]);
        setSolicitudesError("No se pudieron cargar las citas; solo estará disponible el registro sin cita.");
      }
    } catch (fallo) {
      if (!controller.signal.aborted) {
        setError(mensajeApi(fallo, "No se pudo cargar la lista de pacientes."));
        if (fallo?.config?.url?.includes("solicitudes")) setSolicitudesError("No se pudieron cargar las citas; solo estará disponible el registro sin cita.");
      }
    } finally {
      if (!controller.signal.aborted) setCargandoMascotas(false);
    }
  }, [token]);

  useEffect(() => { cargarLista(); return () => controlMascotas.current?.abort(); }, [cargarLista, intento]);

  const cargarHistorial = useCallback(async (mascotaId) => {
    controlHistorial.current?.abort();
    const controller = new AbortController();
    controlHistorial.current = controller;
    setCargandoHistorial(true);
    setError("");
    setConflicto(false);
    setAtenciones([]);
    setVacunas([]);
    setAtencionAdministrada(null);
    setEditarAtencion(false);
    try {
      const [historial, vacunasRegistradas] = await Promise.all([listarHistorialClinico(mascotaId, token, controller.signal), listarVacunasMascota(mascotaId, token, controller.signal)]);
      if (controller.signal.aborted) return;
      if (!Array.isArray(historial) || !Array.isArray(vacunasRegistradas) || historial.some((item) => String(item.mascotaId) !== String(mascotaId))) throw new Error("Respuesta clínica no corresponde al paciente seleccionado.");
      const idsAtencion = new Set(historial.map((item) => String(item.id)));
      if (vacunasRegistradas.some((item) => item.atencionId != null && !idsAtencion.has(String(item.atencionId)))) throw new Error("Respuesta de vacunas no corresponde al paciente seleccionado.");
      setAtenciones([...historial].sort((a, b) => String(b.fechaAtencion || "").localeCompare(String(a.fechaAtencion || ""))));
      setVacunas(vacunasRegistradas);
    } catch (fallo) {
      if (!controller.signal.aborted) setError(mensajeApi(fallo, "No se pudo cargar el historial clínico."));
    } finally {
      if (!controller.signal.aborted) setCargandoHistorial(false);
    }
  }, [token]);

  useEffect(() => () => { controlHistorial.current?.abort(); }, []);

  useEffect(() => {
    if (!pacienteEnlace || !/^\d+$/.test(pacienteEnlace) || mascotaActual.current || mascotas.length === 0) return;
    const encontrada = mascotas.find((item) => String(item.id) === pacienteEnlace);
    if (!encontrada) return;
    mascotaActual.current = encontrada;
    setMascota(encontrada);
    cargarHistorial(encontrada.id);
  }, [pacienteEnlace, mascotas, cargarHistorial]);

  const resultados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase();
    if (!texto) return mascotas;
    return mascotas.filter((item) => [item.nombre, item.propietarioNombre, item.id, item.propietarioId].some((valor) => String(valor ?? "").toLocaleLowerCase().includes(texto)));
  }, [busqueda, mascotas]);

  const citasCompatibles = useMemo(() => solicitudes.filter((item) => String(item.mascotaId) === String(mascota?.id) && item.estado === "COMPLETADA"), [mascota, solicitudes]);
  const vacunasPorAtencion = useMemo(() => vacunas.reduce((mapa, vacuna) => { const llave = String(vacuna.atencionId); mapa[llave] = [...(mapa[llave] || []), vacuna]; return mapa; }, {}), [vacunas]);

  function seleccionarPaciente(item) {
    mascotaActual.current = item;
    setMascota(item);
    if (item.activo === false) { setAtenciones([]); setVacunas([]); setError(""); }
    cargarHistorial(item.id);
  }

  async function escribir(clave, operacion, mensajeExito = "") {
    if (busy) return;
    const pacienteId = mascota?.id;
    setBusy(clave);
    setError("");
    setConflicto(false);
    try {
      await operacion();
      if (mensajeExito) setError(mensajeExito);
      if (pacienteId && String(mascotaActual.current?.id) === String(pacienteId)) await cargarHistorial(pacienteId);
      setEditarAtencion(false);
    } catch (fallo) {
      if (fallo?.response?.status === 409) setConflicto(true);
      if (fallo?.name !== "CanceledError" && fallo?.code !== "ERR_CANCELED") setError(mensajeApi(fallo, "No se pudo completar la operación clínica."));
    } finally {
      setBusy("");
    }
  }

  const atencionActual = atenciones.find((item) => String(item.id) === String(atencionAdministrada));
  const vacunasActuales = vacunasPorAtencion[String(atencionActual?.id)] || [];

  return (
    <section aria-labelledby="titulo-gestion-clinica">
      <div className="mb-4"><span className="badge rounded-pill bg-success-subtle text-success border px-3 py-2 mb-3">Uso interno</span><h1 id="titulo-gestion-clinica" className="fw-bold mb-2">Gestión clínica</h1><p className="text-muted mb-2">Consulta trazable de pacientes y registro clínico para personal autorizado.</p><Link className="btn btn-outline-success" to="/admin/avisos-vacunacion">Consultar avisos de vacunación</Link></div>
      {error && <div className="alert alert-danger" role="alert"><p className="mb-2">{error}</p>{conflicto && <button type="button" className="btn btn-outline-danger" onClick={() => mascota && cargarHistorial(mascota.id)}>Recargar datos actualizados</button>}</div>}
      {solicitudesError && <div className="alert alert-warning" role="alert">{solicitudesError}</div>}
      <div className="row g-4">
        <aside className="col-12 col-xl-4" aria-labelledby="titulo-pacientes">
          <div className="card shadow-sm border-0 h-100"><div className="card-body"><h2 id="titulo-pacientes" className="h5">Seleccionar paciente</h2><p className="small text-muted">Se incluyen mascotas activas e inactivas. Las inactivas quedan en modo consulta.</p><label className="form-label" htmlFor="buscar-paciente">Buscar por mascota, propietario o identificador</label><input id="buscar-paciente" className="form-control mb-3" value={busqueda} onChange={(event) => setBusqueda(event.target.value)} placeholder="Ej.: Firulais, Ana o 10" />{cargandoMascotas ? <p role="status">Cargando pacientes...</p> : <div className="list-group gestion-clinica-paciente" role="listbox" aria-label="Pacientes">{resultados.length === 0 ? <p className="text-muted">No hay pacientes que coincidan.</p> : resultados.map((item) => <button key={item.id} type="button" role="option" aria-selected={String(mascota?.id) === String(item.id)} className={`list-group-item list-group-item-action text-start ${String(mascota?.id) === String(item.id) ? "active" : ""}`} onClick={() => seleccionarPaciente(item)}><div className="d-flex justify-content-between gap-2"><strong>{item.nombre}</strong><span className={`badge ${item.activo === false ? "text-bg-secondary" : "text-bg-success"}`}>{item.activo === false ? "Inactiva" : "Activa"}</span></div><small>{mostrar(item.especie)} · Propietario: {mostrar(item.propietarioNombre)} · ID: {item.id}</small></button>)}</div>}</div></div>
        </aside>
        <div className="col-12 col-xl-8">
          {!mascota && <div className="card border-0 shadow-sm"><div className="card-body"><p className="mb-0">Selecciona una mascota para consultar su historial clínico.</p></div></div>}
          {mascota && <>
            <div className="card border-0 shadow-sm mb-4"><div className="card-body"><div className="d-flex justify-content-between gap-3 flex-wrap"><div><h2 className="h4 mb-1">{mascota.nombre}</h2><p className="text-muted mb-0">{mostrar(mascota.especie)} · Propietario: {mostrar(mascota.propietarioNombre)} · ID: {mascota.id}</p></div><span className={`badge align-self-start ${mascota.activo === false ? "text-bg-secondary" : "text-bg-success"}`}>{mascota.activo === false ? "Mascota inactiva" : "Mascota activa"}</span></div>{mascota.activo === false && <div className="alert alert-secondary mt-3 mb-0">Restricción de interfaz: esta mascota puede consultarse, pero no se ofrecen formularios de escritura mientras esté inactiva.</div>}</div></div>
            {cargandoHistorial && <p role="status">Cargando historial clínico...</p>}
            {!cargandoHistorial && !error && <>
              {mascota.activo !== false && <div className="card border-0 shadow-sm mb-4"><div className="card-body"><h2 className="h5">Registrar atención</h2><p className="small text-muted">Motivo y diagnóstico son obligatorios. Medicamentos y vacunas se agregan después mediante sus endpoints independientes.</p><FormularioAtencion solicitudes={citasCompatibles} onSubmit={(datos) => escribir("atencion", () => crearAtencionClinica(mascota.id, { ...datos, medicamentos: [], vacunas: [] }, token))} enviando={busy === "atencion"} /></div></div>}
              <section aria-labelledby="titulo-atenciones-admin"><h2 id="titulo-atenciones-admin" className="h5">Atenciones ({atenciones.length})</h2>{atenciones.length === 0 ? <p className="alert alert-info">No hay atenciones clínicas registradas.</p> : <div className="d-flex flex-column gap-3">{atenciones.map((atencion) => <article className="card border-0 shadow-sm gestion-clinica-atencion" key={atencion.id}><div className="card-body"><div className="d-flex justify-content-between gap-3 flex-wrap"><div><h3 className="h6 mb-1">{fecha(atencion.fechaAtencion, true)}</h3><p className="mb-1">{mostrar(atencion.motivoConsulta)}</p><small className="text-muted">Solicitud asociada: {atencion.solicitudId ?? "Sin cita"}</small></div><div className="d-flex gap-2"><button type="button" className="btn btn-sm btn-outline-success" onClick={() => setAtencionAdministrada(atencionAdministrada === atencion.id ? null : atencion.id)}>{atencionAdministrada === atencion.id ? "Ocultar" : "Administrar"}</button><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setEditarAtencion(editarAtencion && atencionAdministrada === atencion.id ? false : true) || setAtencionAdministrada(atencion.id)}>{editarAtencion && atencionAdministrada === atencion.id ? "Cerrar edición" : "Editar"}</button></div></div>{atencionAdministrada === atencion.id && <div className="border-top mt-3 pt-3"><ResumenAtencion atencion={atencion}/>{editarAtencion ? <FormularioAtencion inicial={atencion} version={atencion.version ?? 0} onSubmit={(datos) => escribir("atencion-edicion", () => actualizarAtencionClinica(atencion.id, datos, token))} enviando={busy === "atencion-edicion"} boton="Guardar cambios clínicos"/> : <><h4 className="h6 mt-4">Medicamentos</h4>{(atencion.medicamentos || []).length === 0 ? <p className="small text-muted">No hay medicamentos.</p> : <ul className="list-group mb-3">{atencion.medicamentos.map((linea) => <LineaClinica key={linea.id} linea={linea} tipo="medicamento" atencionId={atencion.id} onAnular={(id, lineaId, datos) => escribir(`anular-medicamento-${lineaId}`, () => anularMedicamentoClinico(id, lineaId, datos, token))} onCorregir={(id, lineaId, datos) => escribir(`corregir-medicamento-${lineaId}`, () => corregirMedicamentoClinico(id, lineaId, datos, token))} enviando={Boolean(busy)}/>)}</ul>} {mascota.activo !== false && <details className="mb-3"><summary className="btn btn-sm btn-outline-success">Agregar medicamento</summary><div className="border rounded p-3 mt-2"><FormularioMedicamento onSubmit={(datos) => escribir("medicamento", () => agregarMedicamentoClinico(atencion.id, datos, token))} enviando={busy === "medicamento"}/></div></details>}<h4 className="h6 mt-4">Vacunas</h4>{vacunasActuales.length === 0 ? <p className="small text-muted">No hay vacunas.</p> : <ul className="list-group mb-3">{vacunasActuales.map((linea) => <LineaClinica key={linea.id} linea={linea} tipo="vacuna" atencionId={atencion.id} onAnular={(id, lineaId, datos) => escribir(`anular-vacuna-${lineaId}`, () => anularVacunaClinica(id, lineaId, datos, token))} onCorregir={(id, lineaId, datos) => escribir(`corregir-vacuna-${lineaId}`, () => corregirVacunaClinica(id, lineaId, datos, token))} enviando={Boolean(busy)}/>)}</ul>} {mascota.activo !== false && <details><summary className="btn btn-sm btn-outline-success">Agregar vacuna</summary><div className="border rounded p-3 mt-2"><FormularioVacuna onSubmit={(datos) => escribir("vacuna", () => agregarVacunaClinica(atencion.id, datos, token))} enviando={busy === "vacuna"}/></div></details>}</>}</div>}</div></article>)}</div>}</section>
            </>}
          </>}
        </div>
      </div>
      <div className="visually-hidden" aria-live="polite">{busy ? "Procesando operación clínica" : ""}</div>
      {cargandoMascotas && intento > 0 && <button type="button" className="btn btn-link" onClick={() => setIntento((actual) => actual + 1)}>Reintentar</button>}
    </section>
  );
}

export default PaginaGestionClinica;
