import { useState } from "react";
import Boton from "../atoms/Boton";
import CampoConEtiqueta from "../molecules/CampoConEtiqueta";
import { validarObligatorio, validarCorreo, validarNumero } from "../../utils/validaciones";

function crearValoresIniciales(campos, item) {
  const datos = item || {};
  const valores = {};
  campos.forEach((campo) => {
    valores[campo.id] = datos[campo.id] == null ? "" : String(datos[campo.id]);
  });
  return valores;
}

function validarCampo(campo, valor) {
  if (campo.opcional && !valor.trim()) return "";
  const errorObligatorio = validarObligatorio(valor);
  if (errorObligatorio) {
    return errorObligatorio;
  }
  if (campo.minLength && valor.length < campo.minLength) {
    return `Escribe al menos ${campo.minLength} caracteres.`;
  }
  if (campo.tipo === "email") {
    return validarCorreo(valor);
  }
  if (campo.tipo === "number") {
    return validarNumero(valor, campo.min ?? 0) ||
      (campo.entero && !Number.isInteger(Number(valor)) ? "Ingresa un número entero." : "");
  }
  return "";
}

function FormularioAdmin(props) {
  const [valores, setValores] = useState(() =>
    crearValoresIniciales(props.campos, props.valoresIniciales)
  );
  const [errores, setErrores] = useState({});

  function alCambiar(id, texto) {
    setValores({ ...valores, [id]: texto });
  }

  function alEnviar(evento) {
    evento.preventDefault();

    const nuevosErrores = {};
    props.campos.forEach((campo) => {
      nuevosErrores[campo.id] = validarCampo(campo, valores[campo.id]);
    });
    setErrores(nuevosErrores);

    const hayErrores = Object.values(nuevosErrores).some((mensaje) => mensaje !== "");
    if (hayErrores) {
      return;
    }

    const datos = {};
    props.campos.forEach((campo) => {
      const valor = valores[campo.id];
      if (campo.tipo === "number") {
        datos[campo.id] = Number(valor);
      } else {
        datos[campo.id] = campo.tipo === "password" ? valor : valor.trim();
      }
    });
    props.onGuardar(datos);
  }

  return (
    <form onSubmit={alEnviar} noValidate>
      {props.campos.map((campo) => (
        <CampoConEtiqueta
          key={campo.id}
          id={campo.id}
          etiqueta={campo.etiqueta}
          tipo={campo.tipo}
          opciones={campo.opciones}
          placeholder={campo.placeholder}
          value={valores[campo.id]}
          error={errores[campo.id]}
          onChange={(evento) => alCambiar(campo.id, evento.target.value)}
        />
      ))}

      {props.error && <p className="text-danger" role="alert">{props.error}</p>}

      <div className="d-flex justify-content-end gap-2">
        <Boton texto={props.textoCancelar} variante="outline-secondary" onClick={props.onCancelar} deshabilitado={props.ocupado} />
        <Boton tipo="submit" texto={props.textoGuardar} variante="success" deshabilitado={props.ocupado} />
      </div>
    </form>
  );
}

export default FormularioAdmin;