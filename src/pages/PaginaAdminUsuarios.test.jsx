import { simularApi } from "../test/simularApi";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "../App";
import { registrarAdministrador } from "../services/authService";
import { actualizarUsuario, listarUsuarios, obtenerUsuario } from "../services/usuarioService";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion } from "../utils/autenticacion";

vi.mock("../services/authService", async (original) => ({
  ...await original(),
  registrarAdministrador: vi.fn(),
}));
vi.mock("../services/usuarioService", () => ({ listarUsuarios: vi.fn(), obtenerUsuario: vi.fn(), actualizarUsuario: vi.fn() }));

let restaurarApi;

beforeEach(() => { restaurarApi = simularApi(); });

afterEach(() => {
  cleanup();
  restaurarApi?.();
  restaurarApi = null;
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

it("consulta al usuario por ID y envía el rol elegido al guardar", async () => {
  const token = crearTokenPrueba();
  guardarSesion({ token, usuario: { id: 1, rol: "ADMIN" } });
  const usuario = { id: 2, nombre: "Ana", correo: "ana@example.test", rol: "CLIENTE", activo: true };
  const datosActuales = { ...usuario, nombre: "Ana Pérez" };
  listarUsuarios.mockResolvedValue([usuario]);
  obtenerUsuario.mockResolvedValue(datosActuales);
  actualizarUsuario.mockResolvedValue({ ...datosActuales, rol: "RECEPCIONISTA" });
  window.history.replaceState(null, "", "/admin/usuarios");
  render(<App />);

  fireEvent.click(await screen.findByRole("button", { name: "Editar" }));
  const dialogo = within(await screen.findByRole("dialog"));
  expect(dialogo.getByLabelText("Nombre")).toHaveValue(datosActuales.nombre);
  expect(obtenerUsuario).toHaveBeenCalledWith(usuario.id, token);
  fireEvent.change(dialogo.getByLabelText("Rol"), { target: { value: "RECEPCIONISTA" } });
  fireEvent.click(dialogo.getByRole("button", { name: "Guardar" }));

  expect(await screen.findByRole("cell", { name: "RECEPCIONISTA" })).toBeInTheDocument();
  expect(actualizarUsuario).toHaveBeenCalledWith(usuario.id, {
    nombre: datosActuales.nombre,
    correo: usuario.correo,
    rol: "RECEPCIONISTA",
  }, token);
});
