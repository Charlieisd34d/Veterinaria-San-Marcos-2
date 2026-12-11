import { useState, useRef } from "react";
import { useSesion } from "./useSesion";

import {
  crearCompraMercadoPago,
  consultarPagoMercadoPago,
  cancelarPagoMercadoPago
} from "../services/compraService";

import {
  obtenerPagoPendiente,
  guardarPagoPendiente,
  eliminarPagoPendiente,
  validarCheckoutUrl
} from "../utils/pagoPendiente";

import {
  obtenerClaveCompra,
  finalizarIntentoCompra
} from "../utils/intentoCompra";

import { obtenerSesion } from "../utils/autenticacion";

export function useMercadoPago() {
  const usuarioId = useSesion()?.usuario?.id;
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState("");
  const [, actualizar] = useState(0);
  const solicitudEnCurso = useRef(false);
  const resultadoVerificado = useRef(null);

  const pagoPendiente = obtenerPagoPendiente(usuarioId);

  const refrescar = () => actualizar(prev => prev + 1);

  const ejecutar = async (operacion) => {
    if (solicitudEnCurso.current) return null;

    if (usuarioId == null) {
      setError("Debes iniciar sesión para continuar.");
      return null;
    }

    resultadoVerificado.current = null;
    solicitudEnCurso.current = true;
    setProcesando(true);
    setError("");

    try {
      return await operacion();
    } catch (err) {
      setError(
        err?.response?.data?.mensaje ||
        err?.response?.data?.message ||
        err?.message ||
        "No se pudo completar la operación."
      );

      return null;
    } finally {
      solicitudEnCurso.current = false;
      setProcesando(false);
      refrescar();
    }
  };

  const verificarSesion = () => {
    if (
      String(obtenerSesion()?.usuario?.id) !==
      String(usuarioId)
    ) {
      throw new Error("La sesión ha cambiado.");
    }
  };

  const iniciarPago = (carrito) => ejecutar(async () => {
    verificarSesion();

    let pendiente = obtenerPagoPendiente(usuarioId);

    if (pendiente?.compraId != null) {
      return pendiente;
    }

    if (!pendiente) {
      if (!carrito.length) return null;

      const claveSolicitud = obtenerClaveCompra(
        carrito, "MERCADO_PAGO"
      );

      pendiente = {
        claveSolicitud,
        carrito: carrito.map(item => ({ ...item })),
        detalles: carrito.map(item => ({
          productoId: String(item.id),
          cantidad: Number(item.cantidad)
        }))
      };

      guardarPagoPendiente(usuarioId, pendiente);
    }

    let respuesta;

    try {
      respuesta = await crearCompraMercadoPago(
        pendiente.carrito,
        pendiente.claveSolicitud
      );
    } catch (err) {
      if (
        err?.response?.data?.codigo === "RESERVA_RECHAZADA" &&
        [400, 404, 409].includes(err?.response?.status)
      ) {
        verificarSesion();
        eliminarPagoPendiente(usuarioId, pendiente.claveSolicitud);
        finalizarIntentoCompra(pendiente.claveSolicitud);
      }

      throw err;
    }

    if (respuesta.compraId == null) {
      throw new Error("La respuesta no contiene una compra.");
    }

    const actualizado = {
      ...pendiente,
      compraId: respuesta.compraId,
      ordenId: respuesta.ordenId,
      checkoutUrl: validarCheckoutUrl(respuesta.checkoutUrl)
        ? respuesta.checkoutUrl : null,
      estado: respuesta.estado
    };

    guardarPagoPendiente(usuarioId, actualizado);
    verificarSesion();

    return actualizado;
  });

  const consultarPago = () => ejecutar(async () => {
    verificarSesion();

    const pendiente = obtenerPagoPendiente(usuarioId);

    if (pendiente?.compraId == null) return null;

    const respuesta = await consultarPagoMercadoPago(
      pendiente.compraId
    );

    verificarSesion();

    if (String(respuesta.compraId) !== String(pendiente.compraId)) {
      throw new Error("La respuesta corresponde a otra compra.");
    }

    const resultado = {
      ...pendiente,
      estado: respuesta.estado,
      estadoPago: respuesta.estadoPago
    };

    resultadoVerificado.current = {
      ...resultado,
      detalles: resultado.detalles.map(item => ({ ...item }))
    };

    return resultado;
  });

  const cancelarPago = () => ejecutar(async () => {
    verificarSesion();

    const pendiente = obtenerPagoPendiente(usuarioId);

    if (pendiente?.compraId == null) return null;

    const respuesta = await cancelarPagoMercadoPago(
      pendiente.compraId
    );

    verificarSesion();

    if (String(respuesta.compraId) !== String(pendiente.compraId)) {
      throw new Error("La respuesta corresponde a otra compra.");
    }

    const resultado = {
      ...pendiente,
      estado: respuesta.estado,
      estadoPago: respuesta.estadoPago
    };

    resultadoVerificado.current = {
      ...resultado,
      detalles: resultado.detalles.map(item => ({ ...item }))
    };

    return resultado;
  });

  const finalizarPago = (claveSolicitud, aplicarCompra) => {
    try {
      verificarSesion();

      if (usuarioId == null || solicitudEnCurso.current) {
        return false;
      }

      const pendiente = obtenerPagoPendiente(usuarioId);
      const resultado = resultadoVerificado.current;

      if (
        !pendiente ||
        !resultado ||
        pendiente.claveSolicitud !== claveSolicitud ||
        resultado.claveSolicitud !== claveSolicitud ||
        String(resultado.usuarioId) !== String(usuarioId) ||
        String(resultado.compraId) !== String(pendiente.compraId)
      ) {
        return false;
      }

      const pagada =
        resultado.estado === "PAGADA" &&
        resultado.estadoPago === "PAGADO";

      const cancelada =
        resultado.estado === "CANCELADA" &&
        resultado.estadoPago === "CANCELADO";

      if (!pagada && !cancelada) {
        return false;
      }

      if (pagada) {
        if (typeof aplicarCompra !== "function") {
          throw new Error("No se pudo actualizar el carrito.");
        }

        aplicarCompra(resultado.detalles, claveSolicitud);
      }

      eliminarPagoPendiente(usuarioId, claveSolicitud);
      finalizarIntentoCompra(claveSolicitud);

      resultadoVerificado.current = null;
      refrescar();

      return true;
    } catch (err) {
      setError(err.message || "No se pudo finalizar el pago.");
      return false;
    }
  };

  return {
    pagoPendiente,
    procesando,
    error,
    iniciarPago,
    consultarPago,
    cancelarPago,
    finalizarPago
  };
}
