import EnlaceNavegacion from "../atoms/EnlaceNavegacion";

const AccionesNavegacion = ({
  etiquetaCarrito,
  enlaceCarrito,
  activoCarrito,
  claseIconoCarrito = "bi bi-cart3",
}) => {
  return (
    <div className="d-flex align-items-center gap-3">
      <EnlaceNavegacion
        etiqueta={etiquetaCarrito}
        enlace={enlaceCarrito}
        activo={activoCarrito}
        claseIcono={claseIconoCarrito}
      />
    </div>
  );
}

export default AccionesNavegacion;
