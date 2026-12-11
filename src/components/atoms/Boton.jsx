function Boton(props) {
  const variante = props.variante || "primary";
  const tipo = props.tipo || "button";

  return (
    <button
      type={tipo}
      className={`btn btn-${variante} ${props.className || ""}`.trim()}
      onClick={props.onClick}
      disabled={props.deshabilitado}
      style={props.style}
    >
      {props.texto}
    </button>
  );
}

export default Boton;
