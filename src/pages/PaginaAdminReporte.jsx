import { useEffect, useState } from "react";
import PanelResumen from "../components/organisms/PanelResumen";
import PerfilAdmin from "../components/organisms/PerfilAdmin";
import { useTituloPagina } from "../hooks/useTituloPagina";
import { useSesion } from "../hooks/useSesion";
import { obtenerReporteAdministrativo } from "../services/reporteService";
import { mensajeErrorCatalogo } from "../hooks/useCatalogo";

import reportes from "../data/admin/reporte.json";
import perfil from "../data/admin/perfilAdmin.json";

function formatearPesos(valor) {
  return Number(valor).toLocaleString("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  });
}

function PaginaAdminReportes() {
  const sesion = useSesion();
  const token = sesion?.token;
  const usuario = sesion?.usuario;
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [intento, setIntento] = useState(0);
  const [respuesta, setRespuesta] = useState(null);
  const clave = `${desde}:${hasta}:${intento}`;
  const actual = respuesta?.token === token && respuesta?.clave === clave ? respuesta : null;
  const rangoInvalido = Boolean(desde && hasta && desde > hasta);

  useTituloPagina("Admin · Reportes y perfil");

  useEffect(() => {
    if (!token || rangoInvalido) return;

    const peticion = new AbortController();
    obtenerReporteAdministrativo(token, { desde, hasta }, peticion.signal)
      .then((reporte) => {
        if (!reporte?.solicitudes || !reporte?.compras || !reporte?.inventario) {
          throw new Error("El backend devolvió un reporte con formato inválido.");
        }
        if (!peticion.signal.aborted) setRespuesta({ token, clave, reporte });
      })
      .catch((fallo) => {
        if (!peticion.signal.aborted) {
          setRespuesta({
            token,
            clave,
            error: mensajeErrorCatalogo(fallo, "No se pudo cargar el reporte administrativo."),
          });
        }
      });

    return () => peticion.abort();
  }, [clave, desde, hasta, intento, rangoInvalido, token]);

  const reporte = actual?.reporte;
  const cargando = Boolean(token && !rangoInvalido && !actual);
  const error = rangoInvalido
    ? "La fecha inicial no puede ser posterior a la fecha final."
    : actual?.error;
  const perfilActivo = {
    ...usuario,
    rol: usuario?.rol === "ADMIN" ? "Administrador" : usuario?.rol,
  };
  const datosPerfil = perfil.datos.map(({ clave: campo, ...dato }) => ({
    ...dato,
    texto: perfilActivo[campo] || "—",
  }));
  const totales = {
    total: reporte?.solicitudes.total ?? "—",
    pendientes: reporte?.solicitudes.pendientes ?? "—",
    confirmadas: reporte?.solicitudes.confirmadas ?? "—",
    completadas: reporte?.solicitudes.completadas ?? "—",
    canceladas: reporte?.solicitudes.canceladas ?? "—",
    reprogramadas: reporte?.solicitudes.reprogramadas ?? "—",
    criticos: reporte?.inventario.productosCriticos ?? "—",
  };

  return (
    <>
      <div className="row g-3 align-items-end mb-4">
        <div className="col-12 col-md-4">
          <label className="form-label" htmlFor="reporte-desde">Desde</label>
          <input
            id="reporte-desde"
            className="form-control"
            type="date"
            value={desde}
            onChange={(evento) => setDesde(evento.target.value)}
          />
        </div>
        <div className="col-12 col-md-4">
          <label className="form-label" htmlFor="reporte-hasta">Hasta</label>
          <input
            id="reporte-hasta"
            className="form-control"
            type="date"
            value={hasta}
            onChange={(evento) => setHasta(evento.target.value)}
          />
        </div>
        <div className="col-12 col-md-4">
          <button
            type="button"
            className="btn btn-outline-success"
            disabled={cargando}
            onClick={() => setIntento((valor) => valor + 1)}
          >
            Actualizar reporte
          </button>
        </div>
      </div>
      {cargando && <p role="status">Cargando reporte…</p>}
      {error && (
        <div className="alert alert-danger" role="alert">
          <p>{error}</p>
          {!rangoInvalido && (
            <button type="button" className="btn btn-outline-danger" onClick={() => setIntento((valor) => valor + 1)}>
              Reintentar
            </button>
          )}
        </div>
      )}
      <PanelResumen
        titulo={reportes.titulo}
        descripcion={reportes.descripcion}
        tarjetas={reportes.tarjetas}
        totales={totales}
      />
      {reporte && (
        <div className="row g-4 mt-2">
          <section className="col-12 col-lg-6" aria-labelledby="reporte-compras">
            <div className="card h-100">
              <div className="card-body">
                <h2 className="h5 card-title" id="reporte-compras">Compras</h2>
                <p className="mb-1">Pedidos registrados: {reporte.compras.cantidad}</p>
                <p className="mb-1">Monto declarado: {formatearPesos(reporte.compras.montoDeclarado)}</p>
                {!reporte.compras.montosVerificados && (
                  <p className="small text-muted">Los montos son declarados por el cliente y no están verificados.</p>
                )}
                <h3 className="h6 mt-3">Compras por estado</h3>
                {reporte.compras.porEstado.length > 0 ? (
                  <ul className="mb-0">
                    {reporte.compras.porEstado.map((compra) => (
                      <li key={compra.estado}>{compra.estado}: {compra.cantidad}</li>
                    ))}
                  </ul>
                ) : <p className="mb-0">No hay compras registradas en el período.</p>}
                <h3 className="h6 mt-3">Productos más comprados</h3>
                {reporte.compras.productosMasComprados.length > 0 ? (
                  <ul className="mb-0">
                    {reporte.compras.productosMasComprados.map((producto) => (
                      <li key={producto.productoId}>
                        {producto.nombre}: {producto.unidades} unidades (
                        {formatearPesos(producto.montoDeclarado)} declarados)
                      </li>
                    ))}
                  </ul>
                ) : <p className="mb-0">No hay compras registradas en el período.</p>}
              </div>
            </div>
          </section>
          <section className="col-12 col-lg-6" aria-labelledby="reporte-inventario">
            <div className="card h-100">
              <div className="card-body">
                <h2 className="h5 card-title" id="reporte-inventario">Inventario actual</h2>
                <p className="mb-1">Productos: {reporte.inventario.productos}</p>
                <p className="mb-1">Unidades en stock: {reporte.inventario.unidadesEnStock}</p>
                <p className="mb-1">Categorías: {reporte.inventario.categorias}</p>
                <p className="mb-1">Umbral crítico: {reporte.inventario.umbralStockCritico} unidades</p>
                <p className="mb-0">
                  Valorización referencial: {formatearPesos(reporte.inventario.valorInventarioReferencial)}
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
      <PerfilAdmin titulo={perfil.titulo} datos={datosPerfil} />
    </>
  );
}

export default PaginaAdminReportes;
