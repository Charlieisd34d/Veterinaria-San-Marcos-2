import EncabezadoPublico from "../organisms/EncabezadoPublico";
import AvisoPagina from "../organisms/AvisoPagina";
import PiePagina from "../organisms/PiePagina";
import { useCarrito } from "../../context/CarritoContext";
import { useNavegacionPublica } from "../../hooks/useNavegacionPublica";

import barraSuperior from "../../data/barraSuperior.json";
import navegacion from "../../data/navegacion.json";
import pie from "../../data/pie.json";
import mensajes from "../../data/mensajes.json";

function PlantillaPublica(props = {}) {
  const nav = useNavegacionPublica(navegacion);
  const { totalProductos } = useCarrito();

  return (
    <div className="d-flex flex-column min-vh-100">
      <EncabezadoPublico
        barraSuperior={barraSuperior}
        navegacion={nav.navegacion}
        totalProductos={totalProductos}
        sesionActiva={nav.sesionActiva}
        onNavegar={nav.navegar}
      />

      <AvisoPagina
        mensaje={props.mensaje}
        textoCerrar={mensajes.textoCerrar}
        onCerrar={props.onCerrarMensaje}
      />

      <main className="flex-grow-1 py-5">
        <div className="container">{props.children}</div>
      </main>

      <PiePagina
        nombre={pie.nombre}
        descripcion={pie.descripcion}
        contactos={pie.contactos}
        textoDerechos={pie.textoDerechos}
      />
    </div>
  );
}

export default PlantillaPublica;
