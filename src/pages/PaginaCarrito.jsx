import { useNavigate } from "react-router-dom";
import PlantillaPublica from "../components/templates/PlantillaPublica";
import CarritoOrganismo from "../components/organisms/CarritoOrganismo";
import { useCarrito } from "../context/CarritoContext";
import { useCompra } from "../hooks/useCompra";

export function PaginaCarrito() {
  const {
    carrito,
    actualizarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
    descontarProductosComprados,
    totalProductos,
    totalPrecio
  } = useCarrito();

  const {
    medioPago,
    setMedioPago,
    comprobante,
    compraExitosa,
    procesando,
    error,
    mercadoPagoDisponible,
    pagoPendiente,
    checkoutUrl,
    manejarConsultarPago,
    manejarCancelarPago,
    manejarReintentarPago,
    manejarContinuarPago
  } = useCompra({
    carrito,
    vaciarCarrito,
    descontarProductosComprados
  });

  const navigate = useNavigate();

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
        mercadoPagoDisponible={mercadoPagoDisponible}
        pagoPendiente={pagoPendiente}
        checkoutUrl={checkoutUrl}
        onConsultarPago={manejarConsultarPago}
        onCancelarPago={manejarCancelarPago}
        onReintentarPago={manejarReintentarPago}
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
