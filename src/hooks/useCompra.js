import { useState, useRef } from "react";
import { useMercadoPago } from "./useMercadoPago";
import { validarCheckoutUrl } from "../utils/pagoPendiente";
import { registrarCompra, obtenerCompra } from "../services/compraService";
import { obtenerClaveCompra, finalizarIntentoCompra } from "../utils/intentoCompra";
import { obtenerToken } from "../utils/autenticacion";

export function useCompra({ carrito, vaciarCarrito, descontarProductosComprados }) {
  const [medioPago, setMedioPago] = useState("EFECTIVO");
  const [comprobante, setComprobante] = useState(null);
  const [compraExitosa, setCompraExitosa] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState("");
  const solicitudEnCurso = useRef(false);

  const mercadoPago = useMercadoPago();

  const mercadoPagoDisponible =
    import.meta.env.VITE_MERCADO_PAGO_ENABLED === "true";

  const ejecutarMercadoPago = async (operacion) => {
    if (solicitudEnCurso.current) return;

    solicitudEnCurso.current = true;
    setProcesando(true);
    setError("");

    try {
      const resultado = await operacion();

      if (!resultado) return;

      if (
        resultado.estado === "PAGADA" &&
        resultado.estadoPago === "PAGADO"
      ) {
        const finalizado = mercadoPago.finalizarPago(
          resultado.claveSolicitud,
          descontarProductosComprados
        );

        if (finalizado) {
          setComprobante({
            id: resultado.compraId,
            estadoPago: resultado.estadoPago
          });
          setCompraExitosa(true);

          try {
            const compra = await obtenerCompra(resultado.compraId);

            if (
              String(compra?.id) === String(resultado.compraId) &&
              compra.total != null &&
              Number.isFinite(Number(compra.total))
            ) {
              setComprobante({
                id: resultado.compraId,
                estadoPago: resultado.estadoPago,
                total: compra.total
              });
            }
          } catch {
            // El pago ya fue confirmado.
            // El total puede consultarse en el historial.
          }
        }
      } else if (
        resultado.estado === "CANCELADA" &&
        resultado.estadoPago === "CANCELADO"
      ) {
        mercadoPago.finalizarPago(
          resultado.claveSolicitud
        );
      }
    } catch (err) {
      setError(err.message || "No se pudo completar el pago.");
    } finally {
      solicitudEnCurso.current = false;
      setProcesando(false);
    }
  };

  const manejarConsultarPago = () =>
    ejecutarMercadoPago(mercadoPago.consultarPago);

  const manejarCancelarPago = () =>
    ejecutarMercadoPago(mercadoPago.cancelarPago);

  const manejarReintentarPago = () =>
    ejecutarMercadoPago(() => mercadoPago.iniciarPago(carrito));

  const manejarContinuarPago = async () => {
    if (carrito.length === 0 || solicitudEnCurso.current) return;

    setError("");

    if (!obtenerToken()) {
      setError("Debes iniciar sesión para confirmar tu pedido.");
      return;
    }

    if (mercadoPago.pagoPendiente) {
      setError("Ya tienes un pago pendiente.");
      return;
    }

    if (medioPago === "MERCADO_PAGO") {
      if (!mercadoPagoDisponible) {
        setError("Mercado Pago no esta disponible.");
        return;
      }

      await manejarReintentarPago();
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

  return {
    medioPago,
    setMedioPago,
    comprobante,
    compraExitosa,
    procesando: procesando || mercadoPago.procesando,
    error: mercadoPago.pagoPendiente || medioPago === "MERCADO_PAGO"
      ? mercadoPago.error || error
      : error,
    mercadoPagoDisponible,
    pagoPendiente: mercadoPago.pagoPendiente,
    checkoutUrl: validarCheckoutUrl(
      mercadoPago.pagoPendiente?.checkoutUrl
    ) ? mercadoPago.pagoPendiente.checkoutUrl : null,
    manejarConsultarPago,
    manejarCancelarPago,
    manejarReintentarPago,
    manejarContinuarPago
  };
}
