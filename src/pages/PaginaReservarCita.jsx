import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import PlantillaPublica from "../components/templates/PlantillaPublica";
import FormularioCita from "../components/organisms/FormularioCita";
import { listarMascotas } from "../services/mascotaService";
import { crearCitaApi } from "../services/solicitudesApi";
import { listarServicios, obtenerServicio } from "../services/servicioService";
import { useDisponibilidadServicio } from "../hooks/useDisponibilidadServicio";
import { useSesion } from "../hooks/useSesion";
import { useTituloPagina } from "../hooks/useTituloPagina";

function fechaChile() { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date()); }
function especiesPermitidas(etiqueta) { return { Perro: ["PERRO"], Perra: ["PERRO"], Gato: ["GATO"], Gata: ["GATO"], "Perro / Gato": ["PERRO", "GATO"], "Perra / Gata": ["PERRO", "GATO"], "Ave / Conejo": ["AVE", "CONEJO"], Todas: ["PERRO", "GATO", "AVE", "CONEJO"] }[etiqueta]; }
function compatibilidad(mascota, servicio) {
  if (!mascota || !servicio) return "";
  const especies = (servicio.especies || []).map(especiesPermitidas).filter(Boolean).flat();
  if (especies.length && !especies.includes(String(mascota.especie).toUpperCase())) return "La especie de tu mascota no es compatible con este servicio.";
  const codigo = String(servicio.codigo || "").toUpperCase();
  const macho = ["CI002", "CI004"].includes(codigo);
  const hembra = ["CI001", "CI003", "CI006"].includes(codigo);
  if ((macho && mascota.sexo !== "MACHO") || (hembra && mascota.sexo !== "HEMBRA")) return mascota.sexo === "DESCONOCIDO" ? "El sexo registrado es necesario para este servicio." : "El sexo de tu mascota no es compatible con este servicio.";
  return "";
}
function estadoLegible(estado) { return { PENDIENTE: "Pendiente", CONFIRMADA: "Confirmada", REPROGRAMADA: "Reprogramada", COMPLETADA: "Completada", CANCELADA: "Cancelada" }[estado] || estado || "Pendiente"; }
function mensajeApi(fallo, defecto) { return fallo.response?.data?.mensaje || defecto; }
function esOcupacion(mensaje) { const texto = String(mensaje || "").toLocaleLowerCase(); return texto.includes("horario") && texto.includes("disponib"); }

export default function PaginaReservarCita() {
  useTituloPagina("Reservar cita");
  const { search } = useLocation();
  const navigate = useNavigate();
  const token = useSesion()?.token;
  const preseleccion = new URLSearchParams(search).get("servicioId");
  const [mascotas, setMascotas] = useState([]); const [servicios, setServicios] = useState([]);
  const [mascotaId, setMascotaId] = useState(""); const [servicioId, setServicioId] = useState("");
  const [fecha, setFecha] = useState(fechaChile()); const [horario, setHorario] = useState(""); const [motivo, setMotivo] = useState("");
  const [errores, setErrores] = useState({}); const [errorCarga, setErrorCarga] = useState(""); const [cargando, setCargando] = useState(true); const [enviando, setEnviando] = useState(false); const [confirmacion, setConfirmacion] = useState(null);
  const envioEnCurso = useRef(false);
  const servicio = servicios.find((item) => String(item.id) === String(servicioId));
  const mascota = mascotas.find((item) => String(item.id) === String(mascotaId));
  const errorCompatibilidad = compatibilidad(mascota, servicio);
  const disponibilidad = useDisponibilidadServicio(servicioId, fecha, token, Boolean(mascota && !errorCompatibilidad && !servicio?.requiereCoordinacion));

  useEffect(() => {
    const controller = new AbortController(); setCargando(true); setErrorCarga("");
    Promise.all([listarMascotas(token, controller.signal), listarServicios(controller.signal)]).then(async ([listaMascotas, listaServicios]) => {
      if (controller.signal.aborted) return;
      const activos = listaServicios.filter((item) => item.activo !== false); let seleccionado = null;
      if (/^[1-9]\d*$/.test(preseleccion || "")) { try { seleccionado = await obtenerServicio(preseleccion, controller.signal); } catch { seleccionado = null; } }
      setMascotas(listaMascotas.filter((item) => item.activo !== false)); setServicios(seleccionado?.activo !== false && seleccionado ? [...activos.filter((item) => item.id !== seleccionado.id), seleccionado] : activos);
      if (seleccionado?.activo !== false && seleccionado) setServicioId(String(seleccionado.id)); else if (preseleccion) setErrorCarga("El servicio indicado no existe o no está activo. Puedes seleccionar otro servicio.");
    }).catch((fallo) => { if (!controller.signal.aborted) setErrorCarga(mensajeApi(fallo, "No se pudieron cargar los datos de la reserva.")); }).finally(() => { if (!controller.signal.aborted) setCargando(false); });
    return () => controller.abort();
  }, [preseleccion, token]);

  function cambiarMascota(valor) { setMascotaId(valor); setHorario(""); setErrores({}); }
  function cambiarServicio(valor) { setServicioId(valor); setHorario(""); setErrores({}); }
  function cambiarFecha(valor) { setFecha(valor); setHorario(""); setErrores({}); }

  async function enviar(evento) {
    evento.preventDefault(); if (envioEnCurso.current) return;
    const nuevos = {};
    if (!mascota) nuevos.mascota = "Selecciona una mascota válida."; if (!servicio) nuevos.servicio = "Selecciona un servicio válido."; if (errorCompatibilidad) nuevos.compatibilidad = errorCompatibilidad;
    if (!fecha) nuevos.fecha = "Selecciona una fecha."; if (!horario) nuevos.horario = "Selecciona un horario disponible."; if (!motivo.trim()) nuevos.motivo = "Este campo es obligatorio."; else if (motivo.trim().length > 500) nuevos.motivo = "El motivo no puede superar 500 caracteres.";
    if (!disponibilidad.datos || disponibilidad.datos.disponibilidadReal !== true) nuevos.horario = "Debes verificar la disponibilidad real antes de continuar.";
    setErrores(nuevos); if (Object.keys(nuevos).length) return;
    envioEnCurso.current = true; setEnviando(true);
    try {
      const hora = horario.length === 5 ? `${horario}:00` : horario;
      const creada = await crearCitaApi({ mascotaId: Number(mascotaId), servicioId: Number(servicioId), fechaHora: `${fecha}T${hora}`, motivo: motivo.trim() }, token);
      setConfirmacion(creada);
    } catch (fallo) {
      const mensaje = mensajeApi(fallo, "No se pudo registrar la solicitud.");
      if (fallo.response?.status === 409 && esOcupacion(mensaje)) { setHorario(""); setErrores({ horario: "El horario ya no está disponible. Selecciona otro." }); disponibilidad.reintentar(); }
      else if (fallo.response?.status === 503) setErrores({ envio: "El servicio está temporalmente indisponible. Tus datos se conservaron; puedes reintentar manualmente." });
      else if (!fallo.response) setErrores({ envio: "No pudimos confirmar el resultado de la solicitud. Revisa tu historial antes de intentar nuevamente." });
      else setErrores({ envio: mensaje });
    } finally { envioEnCurso.current = false; setEnviando(false); }
  }

  if (confirmacion) return <PlantillaPublica><div className="alert alert-success" role="status"><h1 className="h4">Solicitud registrada correctamente</h1><p>Estado: {estadoLegible(confirmacion.estado)}.</p><p>Solicitud #{confirmacion.id}</p>{confirmacion.mascota && <p>Mascota: {confirmacion.mascota}</p>}{confirmacion.servicio && <p>Servicio: {confirmacion.servicio}</p>}{confirmacion.motivo && <p>Motivo: {confirmacion.motivo}</p>}{confirmacion.fechaHora && <p>Fecha y hora: {confirmacion.fechaHora}</p>}{confirmacion.duracionReservadaMinutos != null && <p>Duración: {confirmacion.duracionReservadaMinutos} minutos</p>}{confirmacion.precioHistorico != null && <p>Precio histórico: {confirmacion.precioHistorico}</p>}<button type="button" className="btn btn-success me-2" onClick={() => navigate(`/historial-citas/${confirmacion.id}`)}>Ver detalle</button><button type="button" className="btn btn-outline-success" onClick={() => navigate("/historial-citas")}>Ver historial</button></div></PlantillaPublica>;
  return <PlantillaPublica><section aria-labelledby="titulo-reservar-cita"><h1 id="titulo-reservar-cita" className="fw-bold mb-2">Reservar cita veterinaria</h1><p className="text-muted">Selecciona tu mascota, servicio y un horario disponible.</p>{cargando && <p role="status">Cargando datos de reserva…</p>}{errorCarga && <div className="alert alert-warning" role="alert">{errorCarga}</div>}{errores.envio && <div className="alert alert-danger" role="alert">{errores.envio}</div>}{!cargando && !errorCarga && !mascotas.length && <div className="alert alert-info">No tienes mascotas activas registradas. <button type="button" className="btn btn-link p-0 align-baseline" onClick={() => navigate("/mis-mascotas")}>Ir a Mis mascotas</button></div>}{!cargando && <FormularioCita mascotas={mascotas} servicios={servicios} mascotaId={mascotaId} servicioId={servicioId} fecha={fecha} minFecha={fechaChile()} horario={horario} motivo={motivo} errores={{ ...errores, compatibilidad: errorCompatibilidad }} disponibilidad={disponibilidad.datos} cargandoDisponibilidad={disponibilidad.cargando} errorDisponibilidad={disponibilidad.error} enviando={enviando} onMascota={cambiarMascota} onServicio={cambiarServicio} onFecha={cambiarFecha} onHorario={setHorario} onMotivo={setMotivo} onReintentarDisponibilidad={disponibilidad.reintentar} onEnviar={enviar} onIrMascotas={() => navigate("/mis-mascotas")} onIrContacto={() => navigate("/contacto")} />}</section></PlantillaPublica>;
}
