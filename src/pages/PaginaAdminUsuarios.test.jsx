import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import App from "../App";
import { registrarAdministrador } from "../services/authService";
import { listarUsuarios } from "../services/usuarioService";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion } from "../utils/autenticacion";

vi.mock("../services/authService", () => ({ registrarAdministrador: vi.fn() }));
vi.mock("../services/usuarioService", () => ({ listarUsuarios: vi.fn() }));

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.resetAllMocks();
});

it("da de alta un administrador y vuelve a consultar el listado", async () => {
  const token = crearTokenPrueba();
  guardarSesion({ token, usuario: { id: 1, rol: "ADMIN" } });
  const administrador = { id: 2, nombre: "Ana Pérez", correo: "ana@example.test", rol: "ADMIN", activo: true };
  listarUsuarios.mockResolvedValueOnce([]).mockResolvedValueOnce([administrador]);
  registrarAdministrador.mockResolvedValue(administrador);
  window.history.replaceState(null, "", "/admin/usuarios");
  render(<App />);

  await screen.findByText("No hay registros todavía.");
  fireEvent.click(screen.getByRole("button", { name: "Crear administrador" }));
  const dialogo = within(screen.getByRole("dialog"));
  fireEvent.change(dialogo.getByLabelText("Nombre"), { target: { value: administrador.nombre } });
  fireEvent.change(dialogo.getByLabelText("Correo"), { target: { value: administrador.correo } });
  fireEvent.change(dialogo.getByLabelText("Contraseña"), { target: { value: "clave de prueba" } });
  fireEvent.click(dialogo.getByRole("button", { name: "Guardar" }));

  expect(await screen.findByText(administrador.nombre)).toBeInTheDocument();
  expect(registrarAdministrador).toHaveBeenCalledWith({
    nombre: administrador.nombre,
    correo: administrador.correo,
    password: "clave de prueba",
  }, token);
  expect(listarUsuarios).toHaveBeenCalledTimes(2);
});
