import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import PlantillaPublica from "../components/templates/PlantillaPublica";
import CarritoOrganismo from "../components/organisms/CarritoOrganismo";
import { useCarrito } from "../context/CarritoContext";
import { registrarCompra } from "../services/compraService";
import { obtenerToken } from "../utils/autenticacion";

export function PaginaCarrito(props) {
  const {
    carrito,
    actualizarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
    totalProductos,
    totalPrecio
  } = useCarrito();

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
      await registrarCompra(carrito);

      vaciarCarrito();
      setCompraExitosa(true);

    } catch (err) {
      const estado = err?.response?.status;

      if (estado === 401) {
        setError("Tu sesión no es válida. Inicia sesión nuevamente.");
      } else if (estado === 403) {
        setError("No tienes permisos para realizar esta compra.");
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
    <PlantillaPublica
      mensaje={props.mensaje}
      onCerrarMensaje={props.onCerrarMensaje}
      onClickCita={props.onClickCita}
    >
      <CarritoOrganismo
        carrito={carrito}
        totalProductos={totalProductos}
        totalPrecio={totalPrecio}
        compraExitosa={compraExitosa}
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
