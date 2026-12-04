import { useState } from "react";
import Boton from "../atoms/Boton";
import CampoConEtiqueta from "../molecules/CampoConEtiqueta";
import { validarObligatorio } from "../../utils/validaciones";

const VALORES_VACIOS = {
  nombre: "",
  especie: "",
  raza: "",
  sexo: "DESCONOCIDO",
  fechaNacimiento: "",
  pesoKg: "",
  numeroMicrochip: "",
};

function crearValoresIniciales(mascota) {
  return Object.keys(VALORES_VACIOS).reduce((valores, campo) => ({
    ...valores,
    [campo]: mascota?.[campo] == null ? VALORES_VACIOS[campo] : String(mascota[campo]),
  }), {});
}

function validarPeso(valor) {
  if (!valor.trim()) return "";
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(valor.trim()) || Number(valor) <= 0) {
    return "Ingresa un peso positivo con hasta seis enteros y dos decimales.";
  }
  return "";
}

function validarValores(valores) {
  const errores = {};
  errores.nombre = validarObligatorio(valores.nombre);
  if (!errores.nombre && valores.nombre.length > 100) errores.nombre = "Escribe como mÃ¡ximo 100 caracteres.";
  errores.especie = validarObligatorio(valores.especie);
  if (!errores.especie && valores.especie.length > 30) errores.especie = "Escribe como mÃ¡ximo 30 caracteres.";
  if (valores.raza.length > 100) errores.raza = "Escribe como mÃ¡ximo 100 caracteres.";
  if (valores.fechaNacimiento && valores.fechaNacimiento > new Date().toISOString().slice(0, 10)) {
    errores.fechaNacimiento = "La fecha de nacimiento no puede ser futura.";
  }
  errores.pesoKg = validarPeso(valores.pesoKg);
  if (valores.numeroMicrochip.length > 50) errores.numeroMicrochip = "Escribe como mÃ¡ximo 50 caracteres.";
  return Object.fromEntries(Object.entries(errores).filter(([, mensaje]) => mensaje));
}

function prepararDatos(valores, editando, version) {
  const datos = {
    nombre: valores.nombre.trim(),
    especie: valores.especie,
    raza: valores.raza.trim() || null,
    sexo: valores.sexo,
    fechaNacimiento: valores.fechaNacimiento || null,
    pesoKg: valores.pesoKg.trim() ? Number(valores.pesoKg) : null,
    numeroMicrochip: valores.numeroMicrochip.trim() || null,
  };
  if (editando) datos.version = version;
  return datos;
}

function FormularioMascota({ mascota, especies, editando, version, ocupado, error, conflicto, onGuardar, onCancelar, onConsultarActual, onReemplazarActual }) {
  const [valores, setValores] = useState(() => crearValoresIniciales(mascota));
  const [errores, setErrores] = useState({});

  function cambiar(campo, valor) {
    setValores((actuales) => ({ ...actuales, [campo]: valor }));
    setErrores((actuales) => ({ ...actuales, [campo]: "" }));
  }

  function enviar(evento) {
    evento.preventDefault();
    if (ocupado) return;
    const nuevosErrores = validarValores(valores);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;
    onGuardar(prepararDatos(valores, editando, version));
  }

  const opcionesEspecie = especies.map((especie) => ({ valor: especie.codigo, texto: especie.codigo }));
  const opcionesSexo = ["MACHO", "HEMBRA", "DESCONOCIDO"].map((sexo) => ({ valor: sexo, texto: sexo }));

  return (
    <form onSubmit={enviar} noValidate>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <CampoConEtiqueta id="mascota-nombre" etiqueta="Nombre" value={valores.nombre} error={errores.nombre} onChange={(evento) => cambiar("nombre", evento.target.value)} />
      <CampoConEtiqueta id="mascota-especie" etiqueta="Especie" opciones={opcionesEspecie} value={valores.especie} error={errores.especie} onChange={(evento) => cambiar("especie", evento.target.value)} />
      <CampoConEtiqueta id="mascota-raza" etiqueta="Raza" value={valores.raza} error={errores.raza} onChange={(evento) => cambiar("raza", evento.target.value)} />
      <CampoConEtiqueta id="mascota-sexo" etiqueta="Sexo" opciones={opcionesSexo} value={valores.sexo} onChange={(evento) => cambiar("sexo", evento.target.value)} />
      <CampoConEtiqueta id="mascota-fecha-nacimiento" etiqueta="Fecha de nacimiento" tipo="date" value={valores.fechaNacimiento} error={errores.fechaNacimiento} onChange={(evento) => cambiar("fechaNacimiento", evento.target.value)} />
      <CampoConEtiqueta id="mascota-peso" etiqueta="Peso (kg)" tipo="number" value={valores.pesoKg} error={errores.pesoKg} onChange={(evento) => cambiar("pesoKg", evento.target.value)} />
      <CampoConEtiqueta id="mascota-microchip" etiqueta="Número de microchip" value={valores.numeroMicrochip} error={errores.numeroMicrochip} onChange={(evento) => cambiar("numeroMicrochip", evento.target.value)} />

      {conflicto && (
        <div className="alert alert-warning" role="alert">
          <p>{conflicto.mensaje}</p>
          {!conflicto.actual && <Boton texto="Consultar datos actuales" variante="outline-warning" onClick={onConsultarActual} deshabilitado={ocupado} />}
          {conflicto.actual && (
            <>
              <p className="mb-2">Se encontraron datos actuales. Reemplazar tu formulario descartará los cambios locales.</p>
              <Boton texto="Reemplazar con datos actuales" variante="warning" onClick={onReemplazarActual} deshabilitado={ocupado} />
            </>
          )}
        </div>
      )}
      <div className="d-flex justify-content-end gap-2">
        <Boton texto="Cancelar" variante="outline-secondary" onClick={onCancelar} deshabilitado={ocupado} />
        <Boton tipo="submit" texto={editando ? "Guardar cambios" : "Registrar mascota"} variante="success" deshabilitado={ocupado} />
      </div>
    </form>
  );
}

export default FormularioMascota;
