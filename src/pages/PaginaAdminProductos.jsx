import PlantillaAdmin from "../components/templates/PlantillaAdmin";
import SeccionCrud from "../components/organisms/SeccionCrud";
import { useCrud } from "../hooks/useCrud";
import { useTituloPagina } from "../hooks/useTituloPagina";
import { useProductos } from "../hooks/useCatalogo";

import textos from "../data/admin/textosAdmin.json";
import config from "../data/admin/productosConfig.json";

function PaginaAdminProductos() {
  const datos = useProductos();
  const crud = useCrud(datos, textos);

  useTituloPagina("Admin · Catálogo");

  return (
    <PlantillaAdmin mensaje={crud.mensaje} onCerrarMensaje={crud.cerrarMensaje}>
      {datos.error && <button type="button" className="btn btn-outline-success mb-3" onClick={datos.recargar}>Reintentar</button>}
      <SeccionCrud
        config={config}
        textos={textos}
        filas={datos.productos}
        editando={crud.editando}
        ocupado={datos.cargando || Boolean(datos.error) || crud.ocupado}
        errorFormulario={crud.errorFormulario}
        textoVacio={datos.error || (datos.cargando ? "Cargando catálogo…" : textos.vacio)}
        onNuevo={crud.abrirNuevo}
        onEditar={crud.abrirEditar}
        onEliminar={crud.eliminar}
        onGuardar={crud.guardar}
        onCancelar={crud.cancelar}
      />
    </PlantillaAdmin>
  );
}

export default PaginaAdminProductos;