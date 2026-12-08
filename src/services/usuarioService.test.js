import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion, obtenerSesion } from "../utils/autenticacion";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import { iniciarSesion, registrarAdministrador, registrarUsuario } from "./authService";
import { actualizarUsuario, desactivarUsuario, listarUsuarios, obtenerUsuario } from "./usuarioService";
import { crearActualizacionUsuarioDto, crearLoginDto, crearRegistroUsuarioDto } from "../dto/usuarioDto";

const usuario = { id: 1, nombre: "Ana", correo: "ana@test.cl", rol: "CLIENTE", activo: true };
const token = "jwt-de-prueba";
const formulario = { nombre: " Ana ", correo: " ana@test.cl ", password: " clave segura ", rol: "ADMIN" };

let adapterOriginal;
const responder = vi.fn();

beforeEach(() => {
  adapterOriginal = api.defaults.adapter;
  api.defaults.adapter = async (config) => ({
    config,
    data: responder(config),
    status: 200,
    statusText: "OK",
    headers: {},
  });
});

afterEach(() => {
  api.defaults.adapter = adapterOriginal;
  responder.mockReset();
  localStorage.clear();
});

describe("API de usuarios", () => {
  it("envía correo y contraseña y retorna el objeto de sesión completo", async () => {
    const sesion = { token, tipo: "Bearer", usuario };
    responder.mockReturnValue(sesion);
    guardarSesion({ token: crearTokenPrueba(4_000_000_000), usuario });

    expect(await iniciarSesion(crearLoginDto(formulario))).toEqual(sesion);
    const [peticion] = responder.mock.lastCall;
    expect(peticion).toMatchObject({ method: "post", url: "/v1/auth/login" });
    expect(peticion.headers.toJSON()).not.toHaveProperty("Authorization");
    expect(JSON.parse(peticion.data)).toEqual({ correo: "ana@test.cl", password: " clave segura " });
  });

  it("registra con nombre, correo y contraseña", async () => {
    responder.mockReturnValue(usuario);
    guardarSesion({ token: crearTokenPrueba(4_000_000_000), usuario });

    expect(await registrarUsuario(crearRegistroUsuarioDto(formulario))).toEqual(usuario);
    const [peticion] = responder.mock.lastCall;
    expect(peticion).toMatchObject({ method: "post", url: "/v1/auth/registro" });
    expect(peticion.headers.toJSON()).not.toHaveProperty("Authorization");
    expect(JSON.parse(peticion.data)).toEqual({
      nombre: "Ana", correo: "ana@test.cl", password: " clave segura ",
    });
  });

  it("usa el alta administrativa protegida sin enviar el rol", async () => {
    const administrador = { ...usuario, rol: "ADMIN" };
    responder.mockReturnValue(administrador);

    expect(await registrarAdministrador(crearRegistroUsuarioDto(formulario), token)).toEqual(administrador);
    const [peticion] = responder.mock.lastCall;
    expect(peticion).toMatchObject({ method: "post", url: "/v1/auth/admin/registro" });
    expect(peticion.headers.get("Authorization")).toBe(`Bearer ${token}`);
    expect(JSON.parse(peticion.data)).toEqual({
      nombre: "Ana", correo: "ana@test.cl", password: " clave segura ",
    });
  });

  it("lista con autorización y devuelve el arreglo directamente", async () => {
    responder.mockReturnValue([usuario]);

    expect(await listarUsuarios(token)).toEqual([usuario]);
    const [peticion] = responder.mock.lastCall;
    expect(peticion).toMatchObject({ method: "get", url: "/v1/usuarios" });
    expect(peticion.headers.get("Authorization")).toBe(`Bearer ${token}`);
  });

  it("consulta un usuario por ID y autoriza con Bearer", async () => {
    responder.mockReturnValue(usuario);

    expect(await obtenerUsuario(1, token)).toEqual(usuario);
    const [peticion] = responder.mock.lastCall;
    expect(peticion).toMatchObject({ method: "get", url: "/v1/usuarios/1" });
    expect(peticion.headers.get("Authorization")).toBe(`Bearer ${token}`);
  });

  it("edita solo nombre y correo con autorización", async () => {
    responder.mockReturnValue(usuario);

    expect(await actualizarUsuario(1, crearActualizacionUsuarioDto({ ...formulario, rol: undefined }), token)).toEqual(usuario);
    const [peticion] = responder.mock.lastCall;
    expect(peticion).toMatchObject({ method: "put", url: "/v1/usuarios/1" });
    expect(peticion.headers.get("Authorization")).toBe(`Bearer ${token}`);
    expect(JSON.parse(peticion.data)).toEqual({ nombre: "Ana", correo: "ana@test.cl" });
  });

  it("desactiva con autorización aunque la respuesta llegue sin cuerpo", async () => {
    await expect(desactivarUsuario(1, token)).resolves.toBeUndefined();
    const [peticion] = responder.mock.lastCall;
    expect(peticion).toMatchObject({ method: "patch", url: "/v1/usuarios/1/desactivar" });
    expect(peticion.headers.get("Authorization")).toBe(`Bearer ${token}`);
  });
});

it.each([401, 403])("procesa un %s sin cerrar una sesión nueva por una respuesta anterior", async (status) => {
  const anterior = crearTokenPrueba(4_000_000_000);
  const actual = crearTokenPrueba(4_000_000_001);
  guardarSesion({ token: actual, usuario: { ...usuario, rol: "ADMIN" } });
  api.defaults.adapter = async (config) => {
    throw Object.assign(new Error("Acceso rechazado"), { config, response: { status } });
  };

  await expect(listarUsuarios(anterior)).rejects.toThrow("Acceso rechazado");
  expect(obtenerSesion()?.token).toBe(actual);

  await expect(listarUsuarios(actual)).rejects.toThrow("Acceso rechazado");
  expect(obtenerSesion()?.token).toBe(status === 401 ? undefined : actual);
});
