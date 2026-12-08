import { useEffect, useState } from "react";
import {
  actualizarCategoria,
  crearCategoria,
  eliminarCategoria,
  listarCategorias,
} from "../services/categoriaService";
import {
  actualizarProducto,
  crearProducto,
  eliminarProducto,
  listarProductos,
  listarProductosCriticos,
  obtenerProducto,
} from "../services/productoService";
import { useSesion } from "./useSesion";

export function mensajeErrorCatalogo(fallo, porDefecto) {
  if (fallo.response?.status === 403) return "Tu cuenta no tiene permiso para esta operación.";
  return fallo.response?.data?.mensaje ?? porDefecto;
}

function useListado(listarRecurso, crearRecurso, actualizarRecurso, eliminarRecurso, publico = false) {
  const token = useSesion()?.token;
  const tokenLectura = publico ? undefined : token;
  const [filas, setFilas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!publico && !tokenLectura) return;
    const peticion = new AbortController();

    async function cargar() {
      try {
        const lista = await listarRecurso(tokenLectura, peticion.signal);
        if (!Array.isArray(lista)) throw new Error("Listado inválido.");
        if (!peticion.signal.aborted) setFilas(lista);
      } catch (fallo) {
        if (!peticion.signal.aborted) {
          setError(mensajeErrorCatalogo(fallo, "No se pudo cargar el catálogo."));
        }
      } finally {
        if (!peticion.signal.aborted) setCargando(false);
      }
    }

    cargar();
    return () => peticion.abort();
  }, [listarRecurso, publico, tokenLectura, intento]);

  function recargar() {
    setCargando(true);
    setError("");
    setIntento((valor) => valor + 1);
  }

  async function crear(datos) {
    const fila = await crearRecurso(datos, token);
    setFilas((lista) => [...lista, fila]);
  }

  async function actualizar(id, datos) {
    const fila = await actualizarRecurso(id, datos, token);
    setFilas((lista) => lista.map((item) => item.id === id ? fila : item));
  }

  async function eliminar(id) {
    await eliminarRecurso(id, token);
    setFilas((lista) => lista.filter((item) => item.id !== id));
  }

  return { filas, cargando, error, recargar, crear, actualizar, eliminar };
}

export function useProductos({ publico = false } = {}) {
  const datos = useListado(
    listarProductos,
    crearProducto,
    actualizarProducto,
    eliminarProducto,
    publico,
  );
  return { ...datos, productos: datos.filas };
}

export function useCategorias() {
  const datos = useListado(
    listarCategorias,
    crearCategoria,
    actualizarCategoria,
    eliminarCategoria,
  );
  return { ...datos, categorias: datos.filas };
}

export function useProductosCriticos() {
  const token = useSesion()?.token;
  const [respuesta, setRespuesta] = useState(null);
  const [intento, setIntento] = useState(0);
  const actual = respuesta?.token === token && respuesta?.intento === intento
    ? respuesta
    : null;

  useEffect(() => {
    if (!token) return;
    const peticion = new AbortController();

    listarProductosCriticos(token, peticion.signal)
      .then((productos) => {
        if (!Array.isArray(productos)) throw new Error("Listado inválido.");
        if (!peticion.signal.aborted) setRespuesta({ token, intento, productos });
      })
      .catch((fallo) => {
        if (!peticion.signal.aborted) {
          setRespuesta({
            token,
            intento,
            error: mensajeErrorCatalogo(fallo, "No se pudieron cargar los productos críticos."),
          });
        }
      });

    return () => peticion.abort();
  }, [intento, token]);

  return {
    productos: actual?.productos ?? [],
    error: actual?.error ?? "",
    cargando: Boolean(token && !actual),
    recargar: () => setIntento((valor) => valor + 1),
  };
}

export function useProducto(id) {
  const [respuesta, setRespuesta] = useState(null);
  const idValido = /^[1-9]\d*$/.test(id);

  useEffect(() => {
    if (!idValido) return;
    const peticion = new AbortController();

    async function cargar() {
      try {
        const producto = await obtenerProducto(id, undefined, peticion.signal);
        if (!peticion.signal.aborted) setRespuesta({ id, producto });
      } catch (fallo) {
        if (peticion.signal.aborted) return;
        const error = fallo.response?.status === 404 ? "" : mensajeErrorCatalogo(fallo, "No se pudo cargar el producto.");
        setRespuesta({ id, producto: null, error });
      }
    }

    cargar();
    return () => peticion.abort();
  }, [id, idValido]);

  if (!idValido) return { producto: null };
  return respuesta?.id === id ? respuesta : { cargando: true };
}
