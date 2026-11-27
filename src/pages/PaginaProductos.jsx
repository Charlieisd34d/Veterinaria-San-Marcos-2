import PlantillaPublica from '../components/templates/PlantillaPublica';
import CatalogoProductos from '../components/organisms/CatalogoProductos';
import { useProductos } from '../hooks/useCatalogo';

export default function PaginaProductos() {
  const { productos, cargando, error, recargar } = useProductos();

  return (
    <PlantillaPublica>
      {cargando && <p role="status">Cargando productos…</p>}
      {error && (
        <div className="alert alert-danger" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-outline-danger" onClick={recargar}>Reintentar</button>
        </div>
      )}
      {!cargando && !error && (
        <>
          <CatalogoProductos productos={productos} />
          {productos.length === 0 && <p className="text-secondary text-center">El catálogo todavía no tiene productos.</p>}
        </>
      )}
    </PlantillaPublica>
  );
}
