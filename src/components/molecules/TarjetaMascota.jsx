import Boton from "../atoms/Boton";

function TarjetaMascota({ mascota, onDetalle, onEditar, onDesactivar, onHistorial, ocupado = false }) {
  return (
    <article className="card border-0 shadow-sm h-100">
      <div className="card-body d-flex flex-column">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
          <h2 className="h5 card-title mb-0">{mascota.nombre}</h2>
          <i className="bi bi-heart-pulse text-success fs-4" aria-hidden="true"></i>
        </div>
        <p className="text-muted mb-1"><strong>Especie:</strong> {mascota.especie}</p>
        {mascota.raza && <p className="text-muted mb-1"><strong>Raza:</strong> {mascota.raza}</p>}
        {mascota.sexo && <p className="text-muted mb-1"><strong>Sexo:</strong> {mascota.sexo}</p>}
        {mascota.pesoKg != null && <p className="text-muted mb-3"><strong>Peso:</strong> {mascota.pesoKg} kg</p>}
        <div className="d-flex flex-wrap gap-2 mt-auto pt-3">
          <Boton texto="Ver detalle" variante="outline-success" onClick={() => onDetalle(mascota)} deshabilitado={ocupado} />
          <Boton texto="Ver historial clínico" variante="outline-success" onClick={() => onHistorial(mascota)} deshabilitado={ocupado} />
          <Boton texto="Editar" variante="outline-primary" onClick={() => onEditar(mascota)} deshabilitado={ocupado} />
          <Boton texto="Desactivar" variante="outline-danger" onClick={() => onDesactivar(mascota)} deshabilitado={ocupado} />
        </div>
      </div>
    </article>
  );
}

export default TarjetaMascota;
