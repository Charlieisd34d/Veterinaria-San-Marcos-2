import { useEffect, useState } from "react";
import { categoriasApi, productosApi } from "../services/catalogoApi";
import { useSesion } from "./useSesion";

export function mensajeErrorCatalogo(fallo, porDefecto) {
  if (fallo.response?.status === 403) return "Tu cuenta no tiene permiso para esta operación.";
  return fallo.response?.data?.mensaje ?? porDefecto;
}

function useListado(recurso) {
  const token = useSesion()?.token;
  const [filas, setFilas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!token) return;
    const peticion = new AbortController();

    async function cargar() {
      try {
        const lista = await recurso.listar(token, peticion.signal);
        if (!Array.isArray(lista)) throw new Error("Listado inválido.");
        if (!peticion.signal.aborted) setFilas(lista);
      } catch (fallo) {
        if (!peticion.signal.aborted) setError(mensajeErrorCatalogo(fallo, "No se pudo cargar el catálogo."));
      } finally {
        if (!peticion.signal.aborted) setCargando(false);
      }
    }

    cargar();
    return () => peticion.abort();
  }, [recurso, token, intento]);

  function recargar() {
    setCargando(true);
    setError("");
    setIntento((valor) => valor + 1);
  }

  async function crear(datos) {
    const fila = await recurso.crear(datos, token);
    setFilas((lista) => [...lista, fila]);
  }

  async function actualizar(id, datos) {
    const fila = await recurso.actualizar(id, datos, token);
    setFilas((lista) => lista.map((item) => item.id === id ? fila : item));
  }

  async function eliminar(id) {
    await recurso.eliminar(id, token);
    setFilas((lista) => lista.filter((item) => item.id !== id));
  }

  return { filas, cargando, error, recargar, crear, actualizar, eliminar };
}

export function useProductos() {
  const datos = useListado(productosApi);
  return { ...datos, productos: datos.filas };
}

export function useCategorias() {
  const datos = useListado(categoriasApi);
  return { ...datos, categorias: datos.filas };
}

export function useProducto(id) {
  const token = useSesion()?.token;
  const [respuesta, setRespuesta] = useState(null);
  const idValido = /^[1-9]\d*$/.test(id);

  useEffect(() => {
    if (!token || !idValido) return;
    const peticion = new AbortController();

    async function cargar() {
      try {
        const producto = await productosApi.obtener(id, token, peticion.signal);
        if (!peticion.signal.aborted) setRespuesta({ id, producto });
      } catch (fallo) {
        if (peticion.signal.aborted) return;
        const error = fallo.response?.status === 404 ? "" : mensajeErrorCatalogo(fallo, "No se pudo cargar el producto.");
        setRespuesta({ id, producto: null, error });
      }
    }

    cargar();
    return () => peticion.abort();
  }, [id, idValido, token]);

  if (!idValido) return { producto: null };
  return respuesta?.id === id ? respuesta : { cargando: true };
}
