import MapaEmbebido from '../atoms/MapaEmbebido';

export default function MapaInteractivo({
  titulo,
  subtitulo,
  nombre,
  descripcion,
  direccion,
  ciudad,
  region,
  textoIndicaciones,
  urlIndicaciones,
  textoAlternativo,
  urlMapa,
  textoAclaracion,
}) {
  return (
    <section className="mt-5" aria-labelledby="titulo-mapa-contacto">
      <div className="mb-3">
        <h2 id="titulo-mapa-contacto" className="h4 mb-1">{titulo}</h2>
        <p className="text-muted mb-0">{subtitulo}</p>
      </div>

      <div className="row g-3 align-items-stretch">
        <div className="col-lg-8">
          <div className="mapa-contacto border rounded-3 overflow-hidden shadow-sm">
            <MapaEmbebido url={urlMapa} textoAlternativo={textoAlternativo} />
          </div>
          <p className="small text-muted mt-2 mb-0">{textoAclaracion}</p>
        </div>

        <div className="col-lg-4">
          <aside className="card h-100 border-0 shadow-sm" aria-labelledby="titulo-info-ubicacion">
            <div className="card-body d-flex flex-column">
              <span className="badge bg-success-subtle text-success align-self-start">{descripcion}</span>
              <h3 id="titulo-info-ubicacion" className="h5 mt-3 mb-2">{nombre}</h3>
              <p className="text-muted mb-2">{direccion}</p>
              <p className="text-muted mb-4">
                <span className="d-block">{ciudad}</span>
                <span className="d-block">{region}</span>
              </p>
              <a
                className="btn btn-outline-success mt-auto"
                href={urlIndicaciones}
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="bi bi-sign-turn-right me-2" aria-hidden="true"></i>
                {textoIndicaciones}
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
