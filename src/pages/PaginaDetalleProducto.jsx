import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import PlantillaPublica from "../components/templates/PlantillaPublica";
import { useProducto } from "../hooks/useCatalogo";
import { useCarrito } from "../context/CarritoContext";
import DetalleProductoOrganismo from "../components/organisms/DetalleProductoOrganismo";

export default function PaginaDetalleProducto(props) {
  const { id } = useParams();
  const { producto, cargando, error } = useProducto(id);
  const { agregarAlCarrito } = useCarrito();
  const [cantidad, setCantidad] = useState(1);
  const [agregado, setAgregado] = useState(false);

  function manejarAgregar() {
    if (!producto) return;
    agregarAlCarrito(producto, cantidad);
    setAgregado(true);
    setTimeout(() => setAgregado(false), 2000);
  }

  return (
    <PlantillaPublica
      mensaje={props.mensaje}
      onCerrarMensaje={props.onCerrarMensaje}
    >
      {cargando && <p role="status">Cargando producto…</p>}
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      {!cargando && !error && !producto && (
        <section className="text-center py-5">
          <h1 className="h3">Producto no encontrado</h1>
          <Link to="/productos" className="btn btn-outline-success mt-3">Volver al catálogo</Link>
        </section>
      )}
      {!cargando && !error && producto && (
        <DetalleProductoOrganismo
          producto={producto}
          cantidad={cantidad}
          agregado={agregado}
          onCambiarCantidad={setCantidad}
          onAgregar={manejarAgregar}
        />
      )}
    </PlantillaPublica>
  );
}
