import { useState, useMemo } from "react";
import PlantillaPublica from "../components/templates/PlantillaPublica";
import { useProductos } from "../hooks/useCatalogo";
import CatalogoProductos from "../components/organisms/CatalogoProductos";

export function PaginaProductos(props) {
  const { productos = [], cargando, error, recargar } = useProductos({ publico: true });
  const [busqueda, setBusqueda] = useState('');
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('Todas');

  const categorias = useMemo(() => {
    const unicas = new Set(productos.map((p) => p.categoria).filter(Boolean));
    return ['Todas', ...Array.from(unicas)];
  }, [productos]);

  const textoNormalizado = busqueda.trim().toLowerCase();

  const productosFiltrados = useMemo(() => {
    return productos.filter((prod) => {
      const coincideCategoria =
        categoriaSeleccionada === 'Todas' || prod.categoria === categoriaSeleccionada;

      const coincideTexto =
        !textoNormalizado ||
        prod.nombre?.toLowerCase().includes(textoNormalizado) ||
        prod.descripcion?.toLowerCase().includes(textoNormalizado) ||
        prod.categoria?.toLowerCase().includes(textoNormalizado) ||
        prod.principioActivo?.toLowerCase().includes(textoNormalizado);

      return coincideCategoria && coincideTexto;
    });
  }, [productos, categoriaSeleccionada, textoNormalizado]);

  return (
    <PlantillaPublica
      mensaje={props.mensaje}
      onCerrarMensaje={props.onCerrarMensaje}
    >
      {cargando && <p role="status">Cargando productos…</p>}
      {error && (
        <div className="alert alert-danger" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-outline-danger" onClick={recargar}>Reintentar</button>
        </div>
      )}
      <div className="text-center mb-4">
        <span className="badge bg-success-subtle text-success border px-3 py-1 rounded-pill mb-2 fw-medium">
          Farmacia Veterinaria • Stock Oficial
        </span>
        <h1 className="fw-bold display-6" style={{ color: '#123C35', fontFamily: 'serif' }}>
          Medicamentos y Vacunas
        </h1>
        <p className="text-secondary mx-auto mt-2" style={{ maxWidth: '640px' }}>
          Catálogo oficial de farmacia clínica de Veterinaria San Marcos. Consulta disponibilidad y detalles de presentación por especie.
        </p>
      </div>

      {/* Buscador y filtros por categoría */}
      <div className="row justify-content-center mb-4 g-3">
        <div className="col-12 col-md-6 col-lg-5">
          <div className="input-group shadow-sm rounded-pill overflow-hidden border bg-white">
            <span className="input-group-text bg-white border-0 ps-3 text-secondary">
              <i className="bi bi-search"></i>
            </span>
            <input
              type="text"
              className="form-control border-0 shadow-none"
              placeholder="Buscar medicamento, principio activo o especie..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            {busqueda && (
              <button
                type="button"
                className="btn btn-link text-secondary text-decoration-none pe-3"
                onClick={() => setBusqueda('')}
                title="Limpiar búsqueda"
              >
                <i className="bi bi-x-lg"></i>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="d-flex flex-wrap justify-content-center gap-2 mb-5">
        {categorias.map((cat) => {
          const activa = categoriaSeleccionada === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoriaSeleccionada(cat)}
              className={`btn btn-sm rounded-pill px-3 fw-medium ${activa ? 'text-white shadow-sm' : 'btn-outline-secondary bg-white'}`}
              style={activa ? { backgroundColor: '#123C35', borderColor: '#123C35' } : undefined}
            >
              {cat}
            </button>
          );
        })}
      </div>
      {productosFiltrados.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-capsule text-muted display-4 mb-3 d-block"></i>
          <h5 className="fw-bold text-secondary">No encontramos productos con ese criterio</h5>
          <button
            type="button"
            className="btn btn-outline-success btn-sm rounded-pill mt-2"
            onClick={() => {
              setBusqueda('');
              setCategoriaSeleccionada('Todas');
            }}
          >
            Mostrar los {productos.length} productos
          </button>
        </div>
      ) : (
        <CatalogoProductos productos={productosFiltrados} />
      )}
    </PlantillaPublica>
  );
}

export default PaginaProductos;
