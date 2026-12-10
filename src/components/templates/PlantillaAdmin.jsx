import { Outlet, useLocation, useNavigate } from "react-router-dom";
import BarraLateralAdmin from "../organisms/BarraLateralAdmin";
import { useNavegacionAdmin } from "../../hooks/useNavegacionAdmin";
import { cerrarSesion } from "../../utils/autenticacion";

import admin from "../../data/admin/navegacionAdmin.json";

function PlantillaAdmin() {
  const nav = useNavegacionAdmin(admin);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const esModuloClinico = /^\/admin\/(?:solicitudes(?:\/\d+)?|historial-clinico|avisos-vacunacion)\/?$/.test(pathname);

  function cerrarSesionAdmin() {
    cerrarSesion();
    navigate("/", { replace: true });
  }

  return (
    <div className={esModuloClinico ? "d-flex min-vh-100 admin-clinica-layout" : "d-flex min-vh-100"}>
      <BarraLateralAdmin
        tituloMarca={nav.admin.tituloMarca}
        subtituloMarca={nav.admin.subtituloMarca}
        iconoMarca={nav.admin.iconoMarca}
        enlaces={nav.admin.enlaces}
        volver={nav.admin.volver}
        onNavegar={nav.navegar}
        onCerrarSesion={cerrarSesionAdmin}
      />

      <div className="flex-grow-1 bg-light">
        <main className="container-fluid py-4 px-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default PlantillaAdmin;