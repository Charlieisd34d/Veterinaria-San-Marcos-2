import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { CarritoProvider } from "./context/CarritoContext";
import { CategoriasProvider } from "./context/CategoriasContext";
import { ClientesProvider } from "./context/ClientesContext";
import { SolicitudesProvider } from "./context/SolicitudesContext";
import { ProductosProvider } from "./context/ProductosContext";
import PaginaInicio from "./pages/PaginaInicio";
import PaginaServicios from "./pages/PaginaServicios";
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
import PaginaDetalleProducto from "./pages/PaginaDetalleProducto";
import PaginaIniciarSesion from "./pages/PaginaInicioSesion";
import PaginaRegistro from "./pages/PaginaRegistro";
import { ComprobanteCitaCliente, ComprobanteSolicitudAdmin } from "./pages/PaginaSolicitudDetalle";
import PaginaHistorialCitas from "./pages/PaginaHistorialCitas";
import { useSesion, useVencimientoSesion } from "./hooks/useSesion";
import { ROLES, tieneRol } from "./utils/permisos";

function RutaAdminProtegida({ children }) {
  const sesion = useSesion();
  if (!sesion) return <Navigate to="/iniciar-sesion" replace />;
  if (!tieneRol(sesion, [ROLES.ADMIN])) {
    return (
      <main className="container py-5">
        <h1>Acceso denegado</h1>
        <p>Tu cuenta no tiene acceso a la administración.</p>
        <Link to="/">Volver al inicio</Link>
      </main>
    );
  }
  return children;
}

function App() {
  useVencimientoSesion();

  return (
    <CarritoProvider>
      <ProductosProvider>
        <CategoriasProvider>
          <ClientesProvider>
            <SolicitudesProvider>
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<PaginaInicio />} />
                  <Route path="/servicios" element={<PaginaServicios />} />
                  <Route path="/historial-citas" element={<PaginaHistorialCitas />} />
                  <Route path="/historial-citas/:id" element={<ComprobanteCitaCliente />} />
                  <Route path="/productos" element={<PaginaProductos />} />
                  <Route path="/producto/:id" element={<PaginaDetalleProducto />} />
                  <Route path="/nosotros" element={<PaginaNosotros />} />
                  <Route path="/contacto" element={<PaginaContacto />} />
                  <Route path="/blog" element={<PaginaBlog />} />
                  <Route path="/carrito" element={<PaginaCarrito />} />
                  <Route path="/iniciar-sesion" element={<PaginaIniciarSesion />} />
                  <Route path="/registro" element={<PaginaRegistro />} />

                  <Route path="/admin" element={<RutaAdminProtegida><PaginaAdminResumen /></RutaAdminProtegida>} />
                  <Route path="/admin/solicitudes" element={<RutaAdminProtegida><PaginaAdminSolicitudes /></RutaAdminProtegida>} />
                  <Route path="/admin/solicitudes/:id" element={<RutaAdminProtegida><ComprobanteSolicitudAdmin /></RutaAdminProtegida>} />
                  <Route path="/admin/productos" element={<RutaAdminProtegida><PaginaAdminProductos /></RutaAdminProtegida>} />
                  <Route path="/admin/categorias" element={<RutaAdminProtegida><PaginaAdminCategorias /></RutaAdminProtegida>} />
                  <Route path="/admin/clientes" element={<RutaAdminProtegida><PaginaAdminClientes /></RutaAdminProtegida>} />
                  <Route path="/admin/usuarios" element={<RutaAdminProtegida><PaginaAdminUsuarios /></RutaAdminProtegida>} />
                  <Route path="/admin/historial" element={<RutaAdminProtegida><PaginaAdminHistorial /></RutaAdminProtegida>} />
                  <Route path="/admin/reporte" element={<RutaAdminProtegida><PaginaAdminReporte /></RutaAdminProtegida>} />
                  <Route path="/admin/reportes" element={<RutaAdminProtegida><PaginaAdminReporte /></RutaAdminProtegida>} />
                  <Route path="/admin/criticos" element={<RutaAdminProtegida><PaginaAdminCriticos /></RutaAdminProtegida>} />

                  <Route path="*" element={<PaginaNoEncontrada />} />
                </Routes>
              </BrowserRouter>
            </SolicitudesProvider>
          </ClientesProvider>
        </CategoriasProvider>
      </ProductosProvider>
    </CarritoProvider>
  );
}

export default App;
