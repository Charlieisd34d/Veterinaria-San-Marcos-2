import { useEffect, useState } from "react";
import { listarMisCompras, obtenerCompra } from "../services/compraService";
export function useHistorialCompras(id) {
  const [estado, setEstado] = useState({ cargando: true, datos: null, error: "" });
  useEffect(() => {
    let activo = true;
    setEstado({ cargando: true, datos: null, error: "" });
    (id ? obtenerCompra(id) : listarMisCompras()).then(datos => {
      if (activo) setEstado({ cargando: false, datos, error: "" });
    }).catch(() => {
      if (activo) setEstado({ cargando: false, datos: null, error: "No se pudieron consultar las compras." });
    });
    return () => { activo = false; };
  }, [id]);
  return estado;
}
