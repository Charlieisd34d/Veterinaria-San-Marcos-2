import { Link, useParams } from "react-router-dom";
import PlantillaPublica from "../components/templates/PlantillaPublica";
import { useHistorialCompras } from "../hooks/useHistorialCompras";
import { formatearPrecio } from "../utils/formatoPrecio";
export default function PaginaHistorialCompras() {
  const { id } = useParams();
  const { cargando, datos, error } = useHistorialCompras(id);
  return <PlantillaPublica><main className="container py-5">
    <h1 className="text-success">{id ? "Detalle del pedido" : "Mis compras"}</h1>
    {id && <Link to="/historial-compras">Volver al historial</Link>}
    {cargando && <p role="status">Cargando compras…</p>}
    {error && <p role="alert">{error}</p>}
    {!id && Array.isArray(datos) && (datos.length ? datos.map(c => <article key={c.id} className="card p-3 my-3">
      <Link to={`/historial-compras/${c.id}`}>Pedido #{c.id}</Link><p>{c.fecha} · {c.estado} · {formatearPrecio(c.total)}</p>
    </article>) : <p>Aún no tienes compras.</p>)}
    {id && datos && <article className="card p-4 my-3">
      <h2>Pedido #{datos.id}</h2><p>{datos.fecha} · {datos.estado}</p>
      <p>Medio de pago: {datos.medioPago || "No registrado"} · {datos.estadoPago}</p>
      <ul>{datos.detalles.map(d => <li key={d.productoId}>{d.nombre} × {d.cantidad} — {formatearPrecio(d.subtotal)}</li>)}</ul>
      <strong>Total: {formatearPrecio(datos.total)}</strong>
      <p>Comprobante de pedido, no documento tributario.</p>
    </article>}
  </main></PlantillaPublica>;
}
