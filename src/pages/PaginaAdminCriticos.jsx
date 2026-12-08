import SeccionListado from "../components/organisms/SeccionListado";
import { useTituloPagina } from "../hooks/useTituloPagina";
import { useProductosCriticos } from "../hooks/useCatalogo";

import textos from "../data/admin/textosAdmin.json";
import config from "../data/admin/criticosConfig.json";

function PaginaAdminCriticos() {
  const datos = useProductosCriticos();

  useTituloPagina("Admin · Ítems críticos");

  return (
    <>
      {datos.error && (
        <div className="alert alert-danger" role="alert">
          <p>{datos.error}</p>
          <button type="button" className="btn btn-outline-danger" onClick={datos.recargar}>Reintentar</button>
        </div>
      )}
      <SeccionListado
        titulo={config.titulo}
        descripcion={config.descripcion}
        columnas={config.columnas}
        filas={datos.productos}
        textoVacio={datos.cargando ? "Cargando productos…" : textos.vacio}
      />
    </>
  );
}

export default PaginaAdminCriticos;