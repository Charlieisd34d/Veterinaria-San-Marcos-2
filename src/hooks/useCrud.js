import { useState } from "react";
import { useAutoCierre } from "./useAutoCierre";

export function useCrud(datos, textos) {
  const [editando, setEditando] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState("");

  function cerrarMensaje() {
    setMensaje(null);
  }

  useAutoCierre(mensaje, cerrarMensaje, (textos?.segundosAutoCierre ?? 5) * 1000);

  function abrirNuevo() {
    setErrorFormulario("");
    setEditando({});
  }

  function abrirEditar(item) {
    setErrorFormulario("");
    setEditando(item);
  }

  function cancelar() {
    setEditando(null);
  }

  async function guardar(valores) {
    if (ocupado) return;
    setOcupado(true);
    setErrorFormulario("");
    try {
      if (editando?.id !== undefined) {
        await datos.actualizar(editando.id, valores);
        setMensaje(textos.mensajes.actualizado);
      } else {
        await datos.crear(valores);
        setMensaje(textos.mensajes.creado);
      }
      cancelar();
    } catch (fallo) {
      setErrorFormulario(fallo.response?.data?.mensaje ?? "No se pudo guardar el registro.");
    } finally {
      setOcupado(false);
    }
  }

  async function eliminar(id) {
    if (ocupado) return;
    setOcupado(true);
    try {
      await datos.eliminar(id);
      setMensaje(textos.mensajes.eliminado);
    } catch (fallo) {
      setMensaje({ texto: fallo.response?.data?.mensaje ?? "No se pudo eliminar el registro.", variante: "danger" });
    } finally {
      setOcupado(false);
    }
  }

  return {
    editando,
    ocupado,
    errorFormulario,
    mensaje,
    abrirNuevo,
    abrirEditar,
    cancelar,
    guardar,
    eliminar,
    cerrarMensaje,
  };
}
