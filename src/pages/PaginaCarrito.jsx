import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import PlantillaPublica from "../components/templates/PlantillaPublica";
import CarritoOrganismo from "../components/organisms/CarritoOrganismo";
import { useCarrito } from "../context/CarritoContext";
import { registrarCompra } from "../services/compraService";
import { obtenerClaveCompra, finalizarIntentoCompra } from "../utils/intentoCompra";
import { obtenerToken } from "../utils/autenticacion";

export function PaginaCarrito() {
  const {
    carrito,
    actualizarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
    totalProductos,
    totalPrecio
  } = useCarrito();

  const [medioPago, setMedioPago] = useState("EFECTIVO");
  const [comprobante, setComprobante] = useState(null);
  const [compraExitosa, setCompraExitosa] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState("");
  const solicitudEnCurso = useRef(false);
  const navigate = useNavigate();

  const manejarContinuarPago = async () => {
    if (carrito.length === 0 || solicitudEnCurso.current) return;

    setError("");

    if (!obtenerToken()) {
      setError("Debes iniciar sesión para confirmar tu pedido.");
      return;
    }

    solicitudEnCurso.current = true;
    setProcesando(true);

    try {
      const clave = obtenerClaveCompra(carrito, medioPago);
      const compra = await registrarCompra(carrito, medioPago, clave);
      finalizarIntentoCompra(clave);
      setComprobante(compra);

      vaciarCarrito();
      setCompraExitosa(true);

    } catch (err) {
      const estado = err?.response?.status;

      if (estado === 401) {
        setError("Tu sesión no es válida. Inicia sesión nuevamente.");
      } else if (estado === 403) {
        setError("No tienes permisos para realizar esta compra.");
      } else if (estado === 409) {
        setError(err?.response?.data?.mensaje || err?.response?.data?.message || "Stock insuficiente. Revisa las cantidades de tu carrito.");
      } else if (
        err?.code === "ERR_NETWORK" ||
        err?.code === "ECONNABORTED"
      ) {
        setError(
          "No se pudo confirmar la respuesta del servidor. " +
          "Verifica si el pedido fue registrado antes de reintentar."
        );
      } else {
        setError(
          err?.response?.data?.mensaje ||
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Ocurrió un error al confirmar tu pedido."
        );
      }
    } finally {
      solicitudEnCurso.current = false;
      setProcesando(false);
    }
  };

  return (
    <PlantillaPublica>
      <CarritoOrganismo
        carrito={carrito}
        totalProductos={totalProductos}
        totalPrecio={totalPrecio}
        compraExitosa={compraExitosa}
        comprobante={comprobante}
        medioPago={medioPago}
        onCambiarMedioPago={setMedioPago}
        procesando={procesando}
        error={error}
        onActualizarCantidad={actualizarCantidad}
        onEliminar={eliminarDelCarrito}
        onVaciar={vaciarCarrito}
        onContinuarPago={manejarContinuarPago}
        onIrTienda={() => navigate("/productos")}
      />
    </PlantillaPublica>
  );
}

export default PaginaCarrito;
