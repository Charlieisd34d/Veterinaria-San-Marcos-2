import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import AvisoPagina from "../components/organisms/AvisoPagina";
import PanelResumen from "../components/organisms/PanelResumen";
import { useTituloPagina } from "../hooks/useTituloPagina";
import { useCategorias, useProductos } from "../hooks/useCatalogo";
import { useSolicitudesAdministrativas } from "../hooks/useSolicitudesAdministrativas";
import { useClientes } from "../context/ClientesContext";
import { filtrarClientesRegistrados } from "../services/clienteService";
import { listarUsuarios } from "../services/usuarioService";
import { useSesion } from "../hooks/useSesion";
import { filtrarCriticos } from "../utils/stock";

import resumen from "../data/admin/resumen.json";
import criticos from "../data/admin/criticosConfig.json";

function PaginaAdminResumen() {
  const navigate = useNavigate();
  const { productos, cargando, error } = useProductos();
  const { filas: solicitudes, error: errorSolicitudes, cargando: cargandoSolicitudes } = useSolicitudesAdministrativas();
  const datosCategorias = useCategorias();
  const datosClientes = useClientes();
  const token = useSesion()?.token;
  const [totalesCuentas, setTotalesCuentas] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  useTituloPagina("Admin · Resumen");

  useEffect(() => {
    const peticion = new AbortController();

    async function cargarTotalUsuarios() {
      try {
        const usuarios = await listarUsuarios(token, peticion.signal);
        if (peticion.signal.aborted) return;
        if (!Array.isArray(usuarios)) throw new Error("Respuesta inesperada");
        setTotalesCuentas({
          usuarios: usuarios.length,
          clientes: usuarios.filter(({ rol }) => rol === "CLIENTE").length,
        });
      } catch (fallo) {
        if (peticion.signal.aborted) return;
        setTotalesCuentas(null);
        setMensaje({
          texto: fallo.response?.status === 403
            ? "Tu cuenta no tiene permiso para consultar las cuentas registradas."
            : "No se pudieron consultar las cuentas registradas.",
          variante: "danger",
        });
      }
    }

    cargarTotalUsuarios();
    return () => peticion.abort();
  }, [token]);

  const totales = {
    solicitudes: (errorSolicitudes || cargandoSolicitudes) ? "—" : solicitudes.length,
    productos: cargando || error ? "—" : productos.length,
    criticos: cargando || error ? "—" : filtrarCriticos(productos, criticos.umbral).length,
    categorias: datosCategorias.cargando || datosCategorias.error ? "—" : datosCategorias.categorias.length,
    clientes: filtrarClientesRegistrados(datosClientes.clientes).length,
    usuarios: totalesCuentas?.usuarios ?? "—",
    cuentasClientes: totalesCuentas?.clientes ?? "—",
  };

  return (
    <>
      <AvisoPagina mensaje={mensaje} onCerrar={() => setMensaje(null)} />
      {errorSolicitudes && (
        <div className="alert alert-warning" role="status">
          No se pudieron cargar las estadísticas de solicitudes.
        </div>
      )}
      <PanelResumen
        titulo={resumen.titulo}
        descripcion={resumen.descripcion}
        tarjetas={resumen.tarjetas}
        totales={totales}
        textoIr={resumen.textoIr}
        onIr={navigate}
      />
    </>
  );
}

export default PaginaAdminResumen;
