import { useEffect, useState } from "react";
import PlantillaAdmin from "../components/templates/PlantillaAdmin";
import SeccionCrud from "../components/organisms/SeccionCrud";
import { useTituloPagina } from "../hooks/useTituloPagina";
import { crearActualizacionUsuarioDto, crearRegistroUsuarioDto } from "../dto/usuarioDto";
import { registrarAdministrador } from "../services/authService";
import { actualizarUsuario, desactivarUsuario, listarUsuarios, obtenerUsuario } from "../services/usuarioService";
import { useSesion } from "../hooks/useSesion";
import { cerrarSesion, guardarSesion, obtenerSesion } from "../utils/autenticacion";
import { ROLES } from "../utils/permisos";

import textos from "../data/admin/textosAdmin.json";
import config from "../data/admin/usuariosConfig.json";

const campoPassword = { id: "password", etiqueta: "Contraseña", tipo: "password", minLength: 8 };
const campoRol = {
  id: "rol",
  etiqueta: "Rol",
  opcional: true,
  opciones: [
    { valor: "", texto: "Conservar rol actual" },
    { valor: ROLES.ADMIN, texto: "Administrador" },
    { valor: ROLES.RECEPCIONISTA, texto: "Recepcionista" },
    { valor: ROLES.CLIENTE, texto: "Cliente" },
  ],
};
const textosUsuarios = { ...textos, eliminar: "Desactivar" };

function presentarUsuarios(usuarios) {
  return usuarios.map((usuario) => ({
    ...usuario,
    estado: usuario.activo ? "Activo" : "Inactivo",
  }));
}

function PaginaAdminUsuarios() {
  const sesion = useSesion();
  const token = sesion?.token;
  const [usuarios, setUsuarios] = useState([]);
  const [editando, setEditando] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [errorFormulario, setErrorFormulario] = useState("");
  const [cargando, setCargando] = useState(true);
  const [operando, setOperando] = useState(false);
  const [revisionUsuarios, setRevisionUsuarios] = useState(0);

  useTituloPagina("Admin · Usuarios");

  useEffect(() => {
    const peticion = new AbortController();

    async function cargarUsuarios() {
      try {
        const lista = await listarUsuarios(token, peticion.signal);
        if (peticion.signal.aborted) return;
        if (!Array.isArray(lista)) throw new Error("Respuesta inesperada");
        setUsuarios(lista);
      } catch (fallo) {
        if (peticion.signal.aborted) return;
        setMensaje({
          texto: fallo.response?.status === 403
            ? "Tu cuenta no tiene permiso para consultar los usuarios."
            : "No se pudo cargar la lista de usuarios.",
          variante: "danger",
        });
      } finally {
        if (!peticion.signal.aborted) setCargando(false);
      }
    }

    cargarUsuarios();
    return () => peticion.abort();
  }, [revisionUsuarios, token]);

  function abrirFormulario(usuario) {
    setErrorFormulario("");
    setEditando(usuario);
  }

  async function abrirEdicion(fila) {
    if (operando) return;
    setOperando(true);
    setMensaje(null);
    try {
      abrirFormulario(await obtenerUsuario(fila.id, token));
    } catch (fallo) {
      const texto = fallo.response?.status === 404 ? "El usuario ya no existe." : "No se pudo consultar el usuario.";
      manejarError(fallo, (mensajeError) => setMensaje({ texto: mensajeError, variante: "danger" }), texto);
    } finally {
      setOperando(false);
    }
  }

  function manejarError(fallo, mostrarError, texto) {
    if (fallo.response?.status === 403) {
      mostrarError("Tu cuenta no tiene permiso para realizar esta operación.");
      return;
    }
    mostrarError(fallo.response?.data?.mensaje ?? texto);
  }

  async function guardar(valores) {
    if (!editando || operando) return;

    const id = editando.id;
    setOperando(true);
    setErrorFormulario("");
    setMensaje(null);

    try {
      if (id == null) {
        await registrarAdministrador(crearRegistroUsuarioDto(valores), token);
        setCargando(true);
        setRevisionUsuarios((revision) => revision + 1);
      } else {
        const usuario = await actualizarUsuario(id, crearActualizacionUsuarioDto({ ...valores, rol: valores.rol === editando.rol ? "" : valores.rol }), token);
        setUsuarios((lista) => lista.map((fila) => fila.id === id ? usuario : fila));
        if (sesion?.usuario.id === id && obtenerSesion()?.token === token) {
          guardarSesion({ token, usuario });
        }
      }
      setMensaje(id == null ? textos.mensajes.creado : textos.mensajes.actualizado);
      setEditando(null);
    } catch (fallo) {
      manejarError(fallo, setErrorFormulario, "No se pudo guardar el usuario.");
    } finally {
      setOperando(false);
    }
  }

  async function desactivar(id) {
    if (operando) return;

    setOperando(true);
    setMensaje(null);
    try {
      await desactivarUsuario(id, token);
      if (sesion?.usuario.id === id) cerrarSesion(token);
      setUsuarios((lista) => lista.map((fila) => fila.id === id ? { ...fila, activo: false } : fila));
      setMensaje({ texto: "Usuario desactivado.", variante: "success" });
    } catch (fallo) {
      manejarError(fallo, (texto) => setMensaje({ texto, variante: "danger" }), "No se pudo desactivar el usuario.");
    } finally {
      setOperando(false);
    }
  }

  const configFormulario = {
    ...config,
    campos: [...config.campos, editando?.id == null ? campoPassword : campoRol],
  };
  const valoresEdicion = editando?.id != null && !Object.values(ROLES).includes(editando.rol)
    ? { ...editando, rol: "" }
    : editando;

  return (
    <PlantillaAdmin mensaje={mensaje} onCerrarMensaje={() => setMensaje(null)}>
      <SeccionCrud
        config={configFormulario}
        textos={textosUsuarios}
        filas={presentarUsuarios(usuarios)}
        editando={valoresEdicion}
        ocupado={cargando || operando}
        textoVacio={cargando ? "Cargando usuarios…" : textos.vacio}
        errorFormulario={errorFormulario}
        textoNuevo="Crear administrador"
        onNuevo={() => abrirFormulario({})}
        onEditar={abrirEdicion}
        puedeEliminar={(usuario) => usuario.activo}
        onEliminar={desactivar}
        onGuardar={guardar}
        onCancelar={() => abrirFormulario(null)}
      />
    </PlantillaAdmin>
  );
}

export default PaginaAdminUsuarios;
