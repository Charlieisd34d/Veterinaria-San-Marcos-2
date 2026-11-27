import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PlantillaPublica from '../components/templates/PlantillaPublica';
import DetalleProductoOrganismo from '../components/organisms/DetalleProductoOrganismo';
import { useProducto } from '../hooks/useCatalogo';
import { useCarrito } from '../context/CarritoContext';

export default function PaginaDetalleProducto() {
  const { id } = useParams();
  const { producto, cargando, error } = useProducto(id);
  const { agregarAlCarrito } = useCarrito();
  const [cantidad, setCantidad] = useState(1);

  return (
    <PlantillaPublica>
      {cargando && <p role="status">Cargando producto…</p>}
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      {!cargando && !error && (producto ? (
        <DetalleProductoOrganismo
          producto={producto}
          cantidad={cantidad}
          onCambiarCantidad={setCantidad}
          onAgregar={() => agregarAlCarrito(producto, cantidad)}
        />
      ) : (
        <section className="text-center py-5">
          <h1 className="h3">Producto no encontrado</h1>
          <Link to="/productos" className="btn btn-outline-success mt-3">Volver al catálogo</Link>
        </section>
      ))}
    </PlantillaPublica>
  );
}
