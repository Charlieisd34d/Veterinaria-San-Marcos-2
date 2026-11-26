// src/components/organisms/SeccionCrud.jsx
import TituloSeccion from "../atoms/TituloSeccion";
import Parrafo from "../atoms/Parrafo";
import Boton from "../atoms/Boton";
import TablaAdmin from "./TablaAdmin";
import FormularioAdmin from "./FormularioAdmin";
import ModalComun from "../molecules/ModalComun";

function SeccionCrud(props) {

  const abierto = Boolean(props.editando);
  const esNuevo = abierto && props.editando.id == null;
  const nuevo = props.config.nuevo || props.textos.nuevo;
  const textoNuevo = props.textoNuevo ?? `${nuevo} ${props.config.singular}`;
  const tituloModal = esNuevo ? textoNuevo : `${props.textos.editar} ${props.config.singular}`;

  let acciones = props.accionesExtra || [];
  acciones = acciones.concat([
    { texto: props.textos.editar, variante: "outline-primary", onClick: props.onEditar },
  ]);
  if (props.onEliminar) {
    acciones = acciones.concat([
      {
        texto: props.textos.eliminar,
        variante: "outline-danger",
        visible: props.puedeEliminar,
        onClick: (fila) => props.onEliminar(fila.id),
      },
    ]);
  }

  return (
    <section>
      <div className="d-flex justify-content-between align-items-start mb-3">
        <div>
          <TituloSeccion texto={props.config.titulo} />
          <Parrafo texto={props.config.descripcion} />
        </div>
        <Boton
          texto={textoNuevo}
          variante="success"
          onClick={props.onNuevo}
          deshabilitado={props.ocupado}
        />
      </div>

      <TablaAdmin
        columnas={props.config.columnas}
        filas={props.filas}
        acciones={acciones}
        tituloAcciones={props.textos.tituloAcciones}
        textoVacio={props.textoVacio ?? props.textos.vacio}
        ocupado={props.ocupado}
      />

      <ModalComun
        show={abierto}
        onHide={props.ocupado ? undefined : props.onCancelar}
        titulo={tituloModal}
      >
        <FormularioAdmin
          key={props.editando?.id ?? "nuevo"}
          ocupado={props.ocupado}
          error={props.errorFormulario}
          campos={props.config.campos}
          valoresIniciales={props.editando}
          textoGuardar={props.textos.guardar}
          textoCancelar={props.textos.cancelar}
          onGuardar={props.onGuardar}
          onCancelar={props.onCancelar}
        />
      </ModalComun>
    </section>
  );
}

export default SeccionCrud;