import { Link } from "react-router-dom";
import { obtenerImagenProducto } from "../../utils/imagenProducto";

export default function CatalogoProductos({ productos }) {
  return (
    <div className="row g-4">
      {productos.map((producto) => (
        <div key={producto.id} className="col-12 col-sm-6 col-md-4 col-lg-3">
          <div className="card h-100 rounded-4 overflow-hidden d-flex flex-column border-0 shadow-sm">
            <div className="position-relative overflow-hidden" style={{ height: "200px" }}>
              <img
                src={obtenerImagenProducto(producto.imagen)}
                alt={producto.nombre}
                className="w-100 h-100 object-fit-cover"
              />
              {producto.categoria && (
                <span className="position-absolute top-0 start-0 m-3 badge shadow-sm rounded-pill px-2 py-1 small bg-white text-dark">
                  {producto.categoria}
                </span>
              )}
              {typeof producto.stock === "number" && (
                <span className="position-absolute bottom-0 end-0 m-2 badge bg-dark bg-opacity-75 text-white rounded-pill px-2 py-1 small">
                  Stock: {producto.stock}
                </span>
              )}
            </div>
            <div className="card-body d-flex flex-column p-4">
              <h5 className="card-title fw-bold fs-6 mb-2" style={{ color: "#123C35" }}>
                {producto.nombre}
              </h5>
              <p className="card-text text-secondary small flex-grow-1" title={producto.descripcion}>
                {producto.descripcion}
              </p>
              <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
                <span className="fw-bold fs-5" style={{ color: "#123C35" }}>
                  ${producto.precio?.toLocaleString("es-CL")}
                </span>
                <Link
                  to={`/producto/${producto.id}`}
                  className="btn btn-sm text-white px-3 py-2 rounded-3 fw-medium"
                  style={{ backgroundColor: "#123C35" }}
                >
                  Ver detalle
                </Link>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
