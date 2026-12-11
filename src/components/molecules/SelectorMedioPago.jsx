export default function SelectorMedioPago({ valor, onChange, disabled, mercadoPagoDisponible = false }) {
  return <div className="mb-3">
    <label htmlFor="medioPago" className="form-label fw-semibold">Medio de pago</label>
    <select id="medioPago" className="form-select" value={valor || "EFECTIVO"} onChange={e => onChange?.(e.target.value)} disabled={disabled}>
      <option value="EFECTIVO">Efectivo</option>
      <option value="TRANSFERENCIA_SIMULADA">Transferencia simulada</option>
      <option value="TARJETA_SIMULADA">Tarjeta simulada</option>
      {mercadoPagoDisponible && (
        <option value="MERCADO_PAGO">Mercado Pago</option>
      )}
    </select>
    <small className="text-secondary">{valor === "MERCADO_PAGO"
      ? "El pago se realiza en la plataforma de Mercado Pago."
      : "No se solicitan datos bancarios reales."}</small>
  </div>;
}
