import Boton from "../atoms/Boton";

export default function PagoMercadoPagoPendiente({
  pago,
  checkoutUrl,
  procesando,
  error,
  onConsultar,
  onCancelar,
  onReintentar,
  onIrTienda
}) {
  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-6">
          <div className="card border-0 shadow-sm rounded-4 p-4">

            <div className="text-center mb-4">
              <i className="bi bi-clock-history text-primary display-4"></i>

              <h3 className="fw-bold mt-3">
                Pago pendiente
              </h3>

              <p className="text-secondary">
                Tu carrito se conservará hasta confirmar el pago.
              </p>
            </div>

            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}

            {pago.compraId != null ? (
              <>
                <p className="text-center">
                  Pedido #{pago.compraId}
                </p>

                {checkoutUrl && !procesando && (
                  <a
                    href={checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary rounded-pill w-100 mb-3"
                    style={{
                      backgroundColor: "#009EE3",
                      borderColor: "#009EE3"
                    }}
                  >
                    Pagar con Mercado Pago
                  </a>
                )}

                <Boton
                  variante="success"
                  className="rounded-pill w-100 mb-2"
                  deshabilitado={procesando}
                  onClick={onConsultar}
                  texto={procesando
                    ? "Procesando..."
                    : "Verificar estado del pago"}
                />

                <Boton
                  variante="outline-danger"
                  className="rounded-pill w-100 mb-2"
                  deshabilitado={procesando}
                  onClick={onCancelar}
                  texto="Cancelar pago"
                />
              </>
            ) : (
              <Boton
                variante="primary"
                className="rounded-pill w-100 mb-2"
                deshabilitado={procesando}
                onClick={onReintentar}
                texto={procesando
                  ? "Procesando..."
                  : "Recuperar orden"}
              />
            )}

            <Boton
              variante="outline-secondary"
              className="rounded-pill w-100"
              deshabilitado={procesando}
              onClick={onIrTienda}
              texto="Seguir comprando"
            />

          </div>
        </div>
      </div>
    </div>
  );
}
