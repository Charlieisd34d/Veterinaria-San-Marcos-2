import PlantillaPublica from '../components/templates/PlantillaPublica';
import ListaCitas from '../components/organisms/ListaCitas';
import { useListaCitasApi } from '../hooks/useCitasApi';
import { useTituloPagina } from '../hooks/useTituloPagina';

export default function PaginaHistorialCitas() {
  const { datos, error, cargando, reintentar } = useListaCitasApi();
  useTituloPagina('Historial de mis citas');

  return (
    <PlantillaPublica>
      <section aria-labelledby="titulo-historial-citas">
        <h1 id="titulo-historial-citas" className="fw-bold mb-4">Historial de mis citas</h1>
        {cargando && <p role="status">Cargando citas…</p>}
        {error && (
          <div className="alert alert-danger" role="alert">
            <p>{error}</p>
            <button type="button" className="btn btn-outline-danger" onClick={reintentar}>Reintentar</button>
          </div>
        )}
        {datos && <ListaCitas citas={datos} />}
      </section>
    </PlantillaPublica>
  );
}
