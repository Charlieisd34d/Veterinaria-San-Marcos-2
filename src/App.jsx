import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import PlantillaAdmin from "./components/templates/PlantillaAdmin";
import { CarritoProvider } from "./context/CarritoContext";
import { ClientesProvider } from "./context/ClientesContext";
import { SolicitudesProvider } from "./context/SolicitudesContext";
import PaginaInicio from "./pages/PaginaInicio";
import PaginaServicios from "./pages/PaginaServicios";
import PaginaReservarCita from "./pages/PaginaReservarCita";
import PaginaAdminResumen from "./pages/PaginaAdminResumen";
import PaginaAdminSolicitudes from "./pages/PaginaAdminSolicitudes";
import PaginaAdminCategorias from "./pages/PaginaAdminCategorias";
import PaginaAdminProductos from "./pages/PaginaAdminProductos";
import PaginaAdminClientes from "./pages/PaginaAdminClientes";
import PaginaAdminHistorial from "./pages/PaginaAdminHistorial";
import PaginaAdminReporte from "./pages/PaginaAdminReporte";
import PaginaAdminCriticos from "./pages/PaginaAdminCriticos";
import PaginaAdminUsuarios from "./pages/PaginaAdminUsuarios";
import PaginaNoEncontrada from "./pages/PaginaNoEncontrada";
import PaginaProductos from "./pages/PaginaProductos";
import PaginaNosotros from "./pages/PaginaNosotros";
import PaginaContacto from "./pages/PaginaContacto";
import PaginaBlog from "./pages/PaginaBlog";
import PaginaCarrito from "./pages/PaginaCarrito";
import PaginaHistorialCompras from "./pages/PaginaHistorialCompras";
import PaginaDetalleProducto from "./pages/PaginaDetalleProducto";
import PaginaIniciarSesion from "./pages/PaginaInicioSesion";
import PaginaRegistro from "./pages/PaginaRegistro";
import { ComprobanteCitaCliente, ComprobantePedidoAdmin, ComprobanteSolicitudAdmin } from "./pages/PaginaSolicitudDetalle";
import PaginaHistorialCitas from "./pages/PaginaHistorialCitas";
import PaginaMisMascotas from "./pages/PaginaMisMascotas";
import PaginaHistorialClinico from "./pages/PaginaHistorialClinico";
import PaginaGestionClinica from "./pages/PaginaGestionClinica";
import PaginaAvisosVacunacion from "./pages/PaginaAvisosVacunacion";
import { ProveedorVerificacionesSesion, useRevalidacionSesion } from "./hooks/useRevalidacionSesion";
import { useSesion, useVencimientoSesion } from "./hooks/useSesion";
import { ROLES, ROLES_GESTION_CITAS, tieneRol } from "./utils/permisos";

function RutaProtegida({ children, roles }) {
  const sesion = useSesion();
  const { pathname, search } = useLocation();
  const { respuesta, reintentar } = useRevalidacionSesion(sesion?.token);
  const regresar = pathname === "/reservar-cita" ? pathname + search : pathname;
  if (!sesion) return <Navigate to="/iniciar-sesion" state={{ regresar }} replace />;
  if (!respuesta) return <p className="container py-5" role="status">Verificando sesión…</p>;
  if (respuesta.error) {
    return (
      <div className="container py-5">
        <p role="alert">{respuesta.error}</p>
        <button type="button" className="btn btn-outline-success" onClick={reintentar}>Reintentar</button>
      </div>
    );
  }
  if (roles && (!tieneRol(respuesta, roles) || !tieneRol(sesion, roles))) {
    return (
      <div className="container py-5">
        <h1>Acceso denegado</h1>
        <p>Tu cuenta no tiene acceso a este módulo.</p>
        <Link to="/productos">Volver al catálogo</Link>
      </div>
    );
  }
  return children;
}

const rolesAdministracion = [ROLES.ADMIN];
const rolesCliente = [ROLES.CLIENTE];

function RutaAdministrativa() {
  const sesion = useSesion();

  return tieneRol(sesion, ROLES_GESTION_CITAS) ? <PlantillaAdmin /> : <Outlet />;
}

function PersistenciaLocalAdmin() {
  return (
    <ClientesProvider>
      <SolicitudesProvider>
        <Outlet />
      </SolicitudesProvider>
    </ClientesProvider>
  );
}

function App() {
  useVencimientoSesion();

  return (
    <ProveedorVerificacionesSesion>
      <CarritoProvider>
        <ClientesProvider>
          <SolicitudesProvider>
            <BrowserRouter>
            <Routes>
              <Route path="/" element={<PaginaInicio />} />
              <Route path="/servicios" element={<PaginaServicios />} />
              <Route path="/reservar-cita" element={<RutaProtegida roles={rolesCliente}><PaginaReservarCita /></RutaProtegida>} />
              <Route path="/historial-citas" element={<RutaProtegida roles={rolesCliente}><PaginaHistorialCitas /></RutaProtegida>} />
              <Route path="/historial-citas/:id" element={<RutaProtegida roles={rolesCliente}><ComprobanteCitaCliente /></RutaProtegida>} />
              <Route path="/mis-mascotas" element={<RutaProtegida roles={rolesCliente}><PaginaMisMascotas /></RutaProtegida>} />
              <Route path="/avisos-vacunacion" element={<RutaProtegida roles={rolesCliente}><PaginaAvisosVacunacion /></RutaProtegida>} />
              <Route path="/mis-mascotas/:id/historial" element={<RutaProtegida roles={rolesCliente}><PaginaHistorialClinico /></RutaProtegida>} />
              <Route path="/productos" element={<PaginaProductos />} />
              <Route path="/producto/:id" element={<PaginaDetalleProducto />} />
              <Route path="/nosotros" element={<PaginaNosotros />} />
              <Route path="/contacto" element={<PaginaContacto />} />
              <Route path="/blog" element={<PaginaBlog />} />
              <Route path="/historial-compras" element={<RutaProtegida roles={rolesCliente}><PaginaHistorialCompras /></RutaProtegida>} />
              <Route path="/historial-compras/:id" element={<RutaProtegida roles={rolesCliente}><PaginaHistorialCompras /></RutaProtegida>} />
              <Route path="/carrito" element={<PaginaCarrito />} />
              <Route path="/iniciar-sesion" element={<PaginaIniciarSesion />} />
              <Route path="/registro" element={<PaginaRegistro />} />
          <Route element={<RutaAdministrativa />}>
            <Route element={<PersistenciaLocalAdmin />}>
              <Route path="/admin" element={<RutaProtegida roles={rolesAdministracion}><PaginaAdminResumen /></RutaProtegida>} />
              <Route path="/admin/solicitudes" element={<RutaProtegida roles={ROLES_GESTION_CITAS}><PaginaAdminSolicitudes /></RutaProtegida>} />
              <Route path="/admin/historial-clinico" element={<RutaProtegida roles={ROLES_GESTION_CITAS}><PaginaGestionClinica /></RutaProtegida>} />
              <Route path="/admin/avisos-vacunacion" element={<RutaProtegida roles={ROLES_GESTION_CITAS}><PaginaAvisosVacunacion personal /></RutaProtegida>} />
              <Route path="/admin/pedidos/:id" element={<RutaProtegida roles={rolesAdministracion}><ComprobantePedidoAdmin /></RutaProtegida>} />
              <Route path="/admin/clientes" element={<RutaProtegida roles={rolesAdministracion}><PaginaAdminClientes /></RutaProtegida>} />
              <Route path="/admin/historial" element={<RutaProtegida roles={rolesAdministracion}><PaginaAdminHistorial /></RutaProtegida>} />
            </Route>
            <Route path="/admin/solicitudes/:id" element={<RutaProtegida roles={ROLES_GESTION_CITAS}><ComprobanteSolicitudAdmin /></RutaProtegida>} />
            <Route path="/admin/productos" element={<RutaProtegida roles={rolesAdministracion}><PaginaAdminProductos /></RutaProtegida>} />
            <Route path="/admin/categorias" element={<RutaProtegida roles={rolesAdministracion}><PaginaAdminCategorias /></RutaProtegida>} />
            <Route path="/admin/usuarios" element={<RutaProtegida roles={rolesAdministracion}><PaginaAdminUsuarios /></RutaProtegida>} />
            <Route path="/admin/reporte" element={<RutaProtegida roles={rolesAdministracion}><PaginaAdminReporte /></RutaProtegida>} />
            <Route path="/admin/reportes" element={<RutaProtegida roles={rolesAdministracion}><PaginaAdminReporte /></RutaProtegida>} />
            <Route path="/admin/criticos" element={<RutaProtegida roles={rolesAdministracion}><PaginaAdminCriticos /></RutaProtegida>} />
          </Route>

          <Route path="*" element={<PaginaNoEncontrada />} />
            </Routes>
            </BrowserRouter>
          </SolicitudesProvider>
        </ClientesProvider>
      </CarritoProvider>
    </ProveedorVerificacionesSesion>
  );
}

export default App;
