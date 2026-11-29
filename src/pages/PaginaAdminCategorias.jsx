import AvisoPagina from "../components/organisms/AvisoPagina";
import SeccionCrud from "../components/organisms/SeccionCrud";
import { useCrud } from "../hooks/useCrud";
import { useTituloPagina } from "../hooks/useTituloPagina";
import { useCategorias } from "../hooks/useCatalogo";

import textos from "../data/admin/textosAdmin.json";
import config from "../data/admin/categoriasConfig.json";

function PaginaAdminCategorias() {
  const datos = useCategorias();
  const crud = useCrud(datos, textos);

  useTituloPagina("Admin · Categorías");

  return (
    <>
      <AvisoPagina mensaje={crud.mensaje} onCerrar={crud.cerrarMensaje} />
      {datos.error && <button type="button" className="btn btn-outline-success mb-3" onClick={datos.recargar}>Reintentar</button>}
      <SeccionCrud
        config={config}
        textos={textos}
        filas={datos.categorias}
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
    </>
  );
}

export default PaginaAdminCategorias;