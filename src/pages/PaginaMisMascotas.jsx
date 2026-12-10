import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import PlantillaPublica from "../components/templates/PlantillaPublica";
import AvisoPagina from "../components/organisms/AvisoPagina";
import FormularioMascota from "../components/organisms/FormularioMascota";
import TarjetaMascota from "../components/molecules/TarjetaMascota";
import ModalComun from "../components/molecules/ModalComun";
import FilaDato from "../components/molecules/FilaDato";
import {
  actualizarMascota,
  crearMascota,
  desactivarMascota,
  listarEspeciesMascota,
  listarMascotas,
  obtenerMascota,
} from "../services/mascotaService";
import { useSesion } from "../hooks/useSesion";
import { useTituloPagina } from "../hooks/useTituloPagina";

function mensajeApi(fallo, porDefecto) {
  return fallo.response?.data?.mensaje || porDefecto;
}

function clasificarConflicto(mensaje) {
  const texto = mensaje.toLocaleLowerCase();
  if (texto.includes("versi") || texto.includes("modificados")) return "version";
  if (texto.includes("microchip")) return "microchip";
  if (texto.includes("inactiva")) return "inactiva";
  return "otro";
}

function PaginaMisMascotas() {
  useTituloPagina("Mis mascotas");
  const navigate = useNavigate();
  const sesion = useSesion();
  const token = sesion?.token;
  const [mascotas, setMascotas] = useState([]);
  const [especies, setEspecies] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [mensaje, setMensaje] = useState(null);
  const [formulario, setFormulario] = useState(null);
  const [formularioOcupado, setFormularioOcupado] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState("");
  const [conflicto, setConflicto] = useState(null);
  const [revisionFormulario, setRevisionFormulario] = useState(0);
  const [detalle, setDetalle] = useState(null);
  const [detalleVisible, setDetalleVisible] = useState(false);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState("");
  const [mascotaDesactivar, setMascotaDesactivar] = useState(null);
  const [desactivando, setDesactivando] = useState(false);
  const detallePeticion = useRef({ id: 0, controller: null });
  const conflictoPeticion = useRef({ id: 0, controller: null });

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();
    setCargando(true);
    setError("");
    Promise.all([
      listarMascotas(token, controller.signal),
      listarEspeciesMascota(token, controller.signal),
    ])
      .then(([lista, catalogoEspecies]) => {
        if (!Array.isArray(lista) || !Array.isArray(catalogoEspecies)) throw new Error("Respuesta inválida.");
        if (controller.signal.aborted) return;
        setMascotas(lista.filter((mascota) => mascota.activo !== false));
        setEspecies(catalogoEspecies);
      })
      .catch((fallo) => {
        if (!controller.signal.aborted) setError(mensajeApi(fallo, "No se pudieron cargar tus mascotas."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargando(false);
      });
    return () => controller.abort();
  }, [token, intento]);

  useEffect(() => () => {
    detallePeticion.current.controller?.abort();
    conflictoPeticion.current.controller?.abort();
  }, []);

  function abrirFormulario(mascota = null) {
    setErrorFormulario("");
    setConflicto(null);
    setFormulario(mascota ?? {});
    setRevisionFormulario((valor) => valor + 1);
  }

  function cerrarFormulario(forzar = false) {
    if (formularioOcupado && !forzar) return;
    setFormulario(null);
    setErrorFormulario("");
    setConflicto(null);
  }

  async function guardarMascota(datos) {
    if (formularioOcupado) return;
    setFormularioOcupado(true);
    setErrorFormulario("");
    try {
      if (formulario?.id != null) {
        const actualizada = await actualizarMascota(formulario.id, datos, token);
        setMascotas((actuales) => actuales.map((mascota) => mascota.id === actualizada.id ? actualizada : mascota));
        setMensaje({ texto: "Mascota actualizada correctamente.", variante: "success" });
      } else {
        const creada = await crearMascota(datos, token);
        setMascotas((actuales) => [...actuales, creada]);
        setMensaje({ texto: "Mascota registrada correctamente.", variante: "success" });
      }
      cerrarFormulario(true);
    } catch (fallo) {
      const texto = mensajeApi(fallo, "No se pudo guardar la mascota.");
      if (fallo.response?.status === 409) {
        setConflicto({ tipo: clasificarConflicto(texto), mensaje: texto, actual: null });
      } else {
        setErrorFormulario(texto);
      }
    } finally {
      setFormularioOcupado(false);
    }
  }

  async function consultarDatosActuales() {
    if (!formulario?.id || formularioOcupado) return;
    conflictoPeticion.current.controller?.abort();
    const controller = new AbortController();
    const peticionId = conflictoPeticion.current.id + 1;
    conflictoPeticion.current = { id: peticionId, controller };
    setFormularioOcupado(true);
    try {
      const actual = await obtenerMascota(formulario.id, token, controller.signal);
      if (!controller.signal.aborted && conflictoPeticion.current.id === peticionId) {
        setConflicto((valor) => valor ? { ...valor, actual } : valor);
      }
    } catch (fallo) {
      if (!controller.signal.aborted && conflictoPeticion.current.id === peticionId) setErrorFormulario(mensajeApi(fallo, "No se pudieron consultar los datos actuales."));
    } finally {
      if (conflictoPeticion.current.id === peticionId) setFormularioOcupado(false);
    }
  }

  function reemplazarConDatosActuales() {
    if (!conflicto?.actual) return;
    setFormulario(conflicto.actual);
    setConflicto(null);
    setErrorFormulario("");
    setRevisionFormulario((valor) => valor + 1);
  }

  async function abrirDetalle(mascota) {
    detallePeticion.current.controller?.abort();
    const controller = new AbortController();
    const peticionId = detallePeticion.current.id + 1;
    detallePeticion.current = { id: peticionId, controller };
    setDetalleVisible(true);
    setCargandoDetalle(true);
    setErrorDetalle("");
    setDetalle(null);
    try {
      const datos = await obtenerMascota(mascota.id, token, controller.signal);
      if (!controller.signal.aborted && detallePeticion.current.id === peticionId) setDetalle(datos);
    } catch (fallo) {
      if (!controller.signal.aborted && detallePeticion.current.id === peticionId) setErrorDetalle(mensajeApi(fallo, "No se pudo cargar el detalle de la mascota."));
    } finally {
      if (detallePeticion.current.id === peticionId) setCargandoDetalle(false);
    }
  }

  function cerrarDetalle() {
    detallePeticion.current.controller?.abort();
    detallePeticion.current = { id: detallePeticion.current.id + 1, controller: null };
    setDetalleVisible(false);
    setCargandoDetalle(false);
    setDetalle(null);
    setErrorDetalle("");
  }

  async function confirmarDesactivacion() {
    if (!mascotaDesactivar || desactivando) return;
    setDesactivando(true);
    try {
      await desactivarMascota(mascotaDesactivar.id, token);
      setMascotas((actuales) => actuales.filter((mascota) => mascota.id !== mascotaDesactivar.id));
      setMensaje({ texto: "Mascota desactivada. Ya no aparecerá en el listado activo.", variante: "success" });
      setMascotaDesactivar(null);
    } catch (fallo) {
      setMensaje({ texto: mensajeApi(fallo, "No se pudo desactivar la mascota."), variante: "danger" });
    } finally {
      setDesactivando(false);
    }
  }

  return (
    <PlantillaPublica>
      <AvisoPagina mensaje={mensaje} onCerrar={() => setMensaje(null)} />
      <section aria-labelledby="titulo-mis-mascotas">
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
          <div>
            <span className="badge rounded-pill bg-success-subtle text-success border px-3 py-2 mb-3">Cuidado personalizado</span>
            <h1 id="titulo-mis-mascotas" className="fw-bold mb-2">Mis mascotas</h1>
            <p className="text-muted mb-0">Administra la información de tus compañeros para brindarte una atención más completa.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline-success" onClick={() => navigate("/avisos-vacunacion")}>Avisos de vacunación</button>
            <button type="button" className="btn btn-success" onClick={() => abrirFormulario()} disabled={cargando || Boolean(error)}>
              Registrar mascota
            </button>
          </div>
        </div>

        {cargando && <p role="status">Cargando tus mascotas…</p>}
        {!cargando && error && (
          <div className="alert alert-danger" role="alert">
            <p>{error}</p>
            <button type="button" className="btn btn-outline-danger" onClick={() => setIntento((valor) => valor + 1)}>Reintentar</button>
          </div>
        )}
        {!cargando && !error && mascotas.length === 0 && (
          <div className="alert alert-info" role="status">Aún no tienes mascotas registradas. Registra la primera para comenzar.</div>
        )}
        {!cargando && !error && mascotas.length > 0 && (
          <div className="row g-4">
            {mascotas.map((mascota) => (
              <div className="col-12 col-md-6 col-lg-4" key={mascota.id}>
                <TarjetaMascota
                  mascota={mascota}
                  onDetalle={abrirDetalle}
                  onHistorial={(mascota) => navigate(`/mis-mascotas/${mascota.id}/historial`)}
                  onEditar={abrirFormulario}
                  onDesactivar={setMascotaDesactivar}
                  ocupado={desactivando}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <ModalComun show={Boolean(formulario)} onHide={formularioOcupado ? undefined : cerrarFormulario} titulo={formulario?.id ? "Editar mascota" : "Registrar mascota"}>
        <FormularioMascota
          key={`${formulario?.id ?? "nueva"}-${revisionFormulario}`}
          mascota={formulario}
          especies={especies}
          editando={Boolean(formulario?.id)}
          version={formulario?.version}
          ocupado={formularioOcupado}
          error={errorFormulario}
          conflicto={conflicto}
          onGuardar={guardarMascota}
          onCancelar={cerrarFormulario}
          onConsultarActual={consultarDatosActuales}
          onReemplazarActual={reemplazarConDatosActuales}
        />
      </ModalComun>

      <ModalComun show={detalleVisible} onHide={cerrarDetalle} titulo={detalle?.nombre || "Detalle de mascota"}>
        {cargandoDetalle && <p role="status">Cargando detalle…</p>}
        {errorDetalle && <p role="alert" className="text-danger">{errorDetalle}</p>}
        {detalle && (
          <div>
            <FilaDato etiqueta="Nombre" texto={detalle.nombre} />
            <FilaDato etiqueta="Especie" texto={detalle.especie} />
            {detalle.raza && <FilaDato etiqueta="Raza" texto={detalle.raza} />}
            {detalle.sexo && <FilaDato etiqueta="Sexo" texto={detalle.sexo} />}
            {detalle.fechaNacimiento && <FilaDato etiqueta="Fecha de nacimiento" texto={detalle.fechaNacimiento} />}
            {detalle.pesoKg != null && <FilaDato etiqueta="Peso" texto={`${detalle.pesoKg} kg`} />}
            {detalle.numeroMicrochip && <FilaDato etiqueta="Microchip" texto={detalle.numeroMicrochip} />}
          </div>
        )}
      </ModalComun>

      <ModalComun show={Boolean(mascotaDesactivar)} onHide={desactivando ? undefined : () => setMascotaDesactivar(null)} titulo="Desactivar mascota">
        <p>¿Quieres desactivar a «{mascotaDesactivar?.nombre}»? Dejará de aparecer en el listado activo.</p>
        <div className="d-flex justify-content-end gap-2">
          <button type="button" className="btn btn-outline-secondary" onClick={() => setMascotaDesactivar(null)} disabled={desactivando}>Cancelar</button>
          <button type="button" className="btn btn-danger" onClick={confirmarDesactivacion} disabled={desactivando}>{desactivando ? "Desactivando…" : "Desactivar"}</button>
        </div>
      </ModalComun>
    </PlantillaPublica>
  );
}

export default PaginaMisMascotas;
