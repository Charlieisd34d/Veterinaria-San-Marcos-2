import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';

const URL_TILES_OPENSTREETMAP = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATRIBUCION_OPENSTREETMAP = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

const iconoMarcador = L.icon({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function construirEnlaceIndicaciones(direccion) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(direccion)}`;
}

function MapaContacto({ ubicacion }) {
  const latitud = Number(ubicacion?.latitud);
  const longitud = Number(ubicacion?.longitud);
  const direccion = ubicacion?.direccion || '';
  const coordenadasValidas = Number.isFinite(latitud) && Number.isFinite(longitud) && direccion;
  const enlaceIndicaciones = construirEnlaceIndicaciones(direccion);

  return (
    <section className="mt-4" aria-labelledby="titulo-mapa-contacto">
      <h2 id="titulo-mapa-contacto" className="h5 fw-bold text-dark">Encuéntranos</h2>
      <p className="small text-muted mb-2">Ubicación de referencia académica.</p>
      {coordenadasValidas ? (
        <div className="mapa-contacto-contenedor border rounded-3 overflow-hidden shadow-sm">
          <MapContainer
            center={[latitud, longitud]}
            zoom={ubicacion.zoom || 17}
            className="mapa-contacto"
            scrollWheelZoom
            dragging
            zoomControl
          >
            <TileLayer
              attribution={ATRIBUCION_OPENSTREETMAP}
              url={URL_TILES_OPENSTREETMAP}
            />
            <Marker position={[latitud, longitud]} icon={iconoMarcador}>
              <Popup>
                <strong>Veterinaria San Marcos</strong>
                <br />
                Referencia académica
                <br />
                {direccion}
              </Popup>
            </Marker>
          </MapContainer>
        </div>
      ) : (
        <div className="alert alert-warning" role="alert">
          El mapa no está disponible en este momento.
        </div>
      )}
      <a
        className="btn btn-outline-success mt-3"
        href={enlaceIndicaciones}
        target="_blank"
        rel="noreferrer"
      >
        <i className="bi bi-sign-turn-right me-2" aria-hidden="true"></i>
        Cómo llegar
      </a>
      <p className="small text-muted mt-2 mb-0">
        Si el mapa no carga, utiliza el enlace para obtener indicaciones desde tu ubicación actual.
      </p>
    </section>
  );
}

export default MapaContacto;
