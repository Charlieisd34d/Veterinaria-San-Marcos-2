import { useState } from 'react';
import ModalComun from '../molecules/ModalComun';
import CampoConEtiqueta from '../molecules/CampoConEtiqueta';
import TextoError from '../atoms/TextoError';
import Boton from '../atoms/Boton';
import { validarObligatorio } from '../../utils/validaciones';

export default function FormularioCita({ show, onHide, titulo, campos, textoBoton, varianteBoton, onEnviar }) {
  const [valores, setValores] = useState({});
  const [errores, setErrores] = useState({});
  const [errorEnvio, setErrorEnvio] = useState('');
  const [enviando, setEnviando] = useState(false);

  function alCambiar(id, texto) {
    setValores((prev) => ({ ...prev, [id]: texto }));
    setErrores((prev) => ({ ...prev, [id]: '' }));
  }

  async function alEnviar(evento) {
    evento.preventDefault();
    if (enviando) return;

    const nuevosErrores = {};
    for (const campo of campos) {
      const valor = (valores[campo.id] ?? '').trim();
      const obligatorio = validarObligatorio(valor);
      if (obligatorio) nuevosErrores[campo.id] = obligatorio;
      else if (campo.maxLength && valor.length > campo.maxLength) {
        nuevosErrores[campo.id] = `Escribe como máximo ${campo.maxLength} caracteres.`;
      } else if (campo.tipo === 'datetime-local' && !(Date.parse(valor) > Date.now())) {
        nuevosErrores[campo.id] = 'Selecciona una fecha y hora futuras.';
      }
    }

    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length) return;

    setErrorEnvio('');
    setEnviando(true);
    try {
      await onEnviar(valores);
    } catch (fallo) {
      setErrorEnvio(fallo.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <ModalComun show={show} onHide={() => !enviando && onHide()} titulo={titulo}>
      <form onSubmit={alEnviar} noValidate>
        {errorEnvio && <div className="alert alert-danger" role="alert">{errorEnvio}</div>}
        {campos.map((campo) => (
          <div key={campo.id} className="mb-3">
            <CampoConEtiqueta
              id={campo.id}
              etiqueta={campo.etiqueta}
              tipo={campo.tipo}
              placeholder={campo.placeholder}
              value={valores[campo.id] ?? ''}
              onChange={(evento) => alCambiar(campo.id, evento.target.value)}
            />
            {errores[campo.id] && <TextoError texto={errores[campo.id]} />}
          </div>
        ))}

        <div className="mt-4 text-center">
          <Boton tipo="submit" texto={textoBoton} variante={varianteBoton} deshabilitado={enviando} />
        </div>
      </form>
    </ModalComun>
  );
}
