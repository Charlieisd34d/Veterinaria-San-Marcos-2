import AvisosVacunacion from "../components/organisms/AvisosVacunacion";
import PlantillaPublica from "../components/templates/PlantillaPublica";
import { useSesion } from "../hooks/useSesion";
import { useTituloPagina } from "../hooks/useTituloPagina";

export default function PaginaAvisosVacunacion({ personal = false }) {
  useTituloPagina("Avisos de vacunación");
  const token = useSesion()?.token;
  const contenido = <AvisosVacunacion key={token} token={token} personal={personal} />;
  return personal ? contenido : <PlantillaPublica>{contenido}</PlantillaPublica>;
}
