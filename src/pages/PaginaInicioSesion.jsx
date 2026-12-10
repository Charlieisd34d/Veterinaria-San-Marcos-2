import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import PlantillaPublica from "../components/templates/PlantillaPublica";
import FormularioLogin from "../components/organisms/FormularioLogin";
import SesionCliente from "../components/organisms/SesionCliente";
import { crearLoginDto } from "../dto/usuarioDto";
import { iniciarSesion } from "../services/authService";
import { cerrarSesion, guardarSesion } from "../utils/autenticacion";
import { useSesion } from "../hooks/useSesion";
import { ROLES, tieneRol } from "../utils/permisos";

function PaginaInicioSesion() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const correoRegistrado = state?.correoRegistrado;
  const [correo, setCorreo] = useState(correoRegistrado ?? "");
  const sesion = useSesion();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const regresar = state?.regresar;
  const volverAlCatalogo = regresar === "/productos" || (typeof regresar === "string" && regresar.startsWith("/producto/"));
  const volverAHistorial = typeof regresar === "string"
    && (regresar === "/historial-citas" || regresar.startsWith("/historial-citas/"));
  const volverAReserva = typeof regresar === "string"
    && (regresar === "/reservar-cita" || regresar.startsWith("/reservar-cita?"));
  if (sesion && (volverAlCatalogo || ((volverAHistorial || volverAReserva) && tieneRol(sesion, [ROLES.CLIENTE])))) {
    return <Navigate to={regresar} replace />;
  }
  if (tieneRol(sesion, [ROLES.ADMIN])) return <Navigate to="/admin" replace />;

  function salir() {
    cerrarSesion();
    setPassword("");
    navigate("/iniciar-sesion", { replace: true });
  }

  if (sesion) {
    return (
      <PlantillaPublica>
        <SesionCliente nombre={sesion.usuario.nombre} correo={sesion.usuario.correo} onCerrarSesion={salir} />
      </PlantillaPublica>
    );
  }

  async function alIniciarSesion(evento) {
    evento.preventDefault();
    if (enviando) return;

    setError("");
    setEnviando(true);
    try {
      const respuesta = await iniciarSesion(crearLoginDto({ correo, password }));
      const { token, usuario } = respuesta ?? {};
      if (!guardarSesion({ token, usuario })) {
        setError("La API devolvió una sesión incompleta.");
        return;
      }
      setPassword("");
      if (usuario.rol === ROLES.RECEPCIONISTA) {
        navigate(volverAlCatalogo ? regresar : "/admin/solicitudes", { replace: true });
      }
    } catch (fallo) {
      setError(fallo.response?.data?.mensaje ?? "No se pudo iniciar sesión. Verifica la conexión con la API.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <PlantillaPublica>
      <FormularioLogin
        correo={correo}
        cuentaCreada={Boolean(correoRegistrado)}
        password={password}
        error={error}
        enviando={enviando}
        onCambiarCorreo={setCorreo}
        onCambiarPassword={setPassword}
        onSubmit={alIniciarSesion}
      />
    </PlantillaPublica>
  );
}

export default PaginaInicioSesion;
