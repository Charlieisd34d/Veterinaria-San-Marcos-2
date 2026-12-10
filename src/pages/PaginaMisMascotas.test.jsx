import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { falloApi, simularApi } from "../test/simularApi";
import { crearTokenPrueba } from "../test/tokenPrueba";
import { guardarSesion } from "../utils/autenticacion";

const especies = [
  { id: 1, codigo: "PERRO" },
  { id: 2, codigo: "GATO" },
];

const mascota = {
  id: 10,
  propietarioId: 101,
  nombre: "Firulais",
  especie: "PERRO",
  especieId: 1,
  raza: "Mestizo",
  sexo: "MACHO",
  fechaNacimiento: "2022-05-10",
  pesoKg: 12.5,
  numeroMicrochip: "ABC123",
  activo: true,
  version: 0,
};

let restaurarApi;

beforeEach(() => localStorage.clear());

afterEach(() => {
  restaurarApi?.();
  restaurarApi = null;
  cleanup();
  window.history.replaceState(null, "", "/");
});

function iniciarSesion(rol = "CLIENTE") {
  guardarSesion({ token: crearTokenPrueba(), usuario: { id: 101, nombre: "Ana", correo: "ana@test.cl", rol } });
}

function abrir(ruta = "/mis-mascotas") {
  cleanup();
  window.history.replaceState(null, "", ruta);
  render(<App />);
}

function responderCatalogo({ lista = [mascota], especiesDisponibles = especies } = {}) {
  return ({ url }) => {
    if (url === "/v1/mascotas") return lista;
    if (url === "/v1/mascotas/especies") return especiesDisponibles;
    if (url === "/v1/mascotas/10") return mascota;
  };
}

describe("Mis mascotas", () => {
  it("redirige al visitante y permite el acceso al CLIENTE", async () => {
    abrir();
    expect(await screen.findByRole("heading", { name: "Iniciar sesión" })).toBeInTheDocument();

    iniciarSesion();
    restaurarApi = simularApi(responderCatalogo());
    abrir();
    expect(await screen.findByRole("heading", { name: "Mis mascotas" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mis mascotas" })).toBeInTheDocument();
  });

  it.each(["ADMIN", "RECEPCIONISTA"])("deniega el acceso al rol %s y oculta la opción de navegación", async (rol) => {
    iniciarSesion(rol);
    restaurarApi = simularApi(() => undefined);
    abrir();
    expect(await screen.findByRole("heading", { name: "Acceso denegado" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Mis mascotas" })).not.toBeInTheDocument();
  });

  it("carga mascotas y especies, muestra estado vacío y permite reintentar un error", async () => {
    iniciarSesion();
    let intentos = 0;
    restaurarApi = simularApi(({ url, ...config }) => {
      if (url === "/v1/mascotas" || url === "/v1/mascotas/especies") {
        if (intentos++ === 0) throw falloApi({ ...config, url }, 503, "API no disponible");
        return url.endsWith("especies") ? especies : [];
      }
    });
    abrir();
    expect(await screen.findByRole("alert")).toHaveTextContent("API no disponible");
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText(/no tienes mascotas registradas/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Registrar mascota" })).toBeInTheDocument();
  });

  it("consulta el catálogo de especies y usa sus códigos en el formulario", async () => {
    iniciarSesion();
    const especiesCompletas = [
      { id: 1, codigo: "PERRO" },
      { id: 2, codigo: "GATO" },
      { id: 3, codigo: "AVE" },
      { id: 4, codigo: "CONEJO" },
    ];
    let consultasEspecies = 0;
    const peticiones = [];
    restaurarApi = simularApi((config) => {
      if (config.url === "/v1/mascotas" && config.method === "get") return [];
      if (config.url === "/v1/mascotas/especies") {
        consultasEspecies += 1;
        return especiesCompletas;
      }
      if (config.url === "/v1/mascotas" && config.method === "post") {
        peticiones.push(JSON.parse(config.data));
        return { ...mascota, id: 11 };
      }
    });

    abrir();
    await screen.findByText(/no tienes mascotas registradas/);
    expect(consultasEspecies).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Registrar mascota" }));
    const dialogo = within(await screen.findByRole("dialog"));
    const selector = dialogo.getByLabelText("Especie");
    expect(within(selector).getByRole("option", { name: "PERRO" })).toBeInTheDocument();
    expect(within(selector).getByRole("option", { name: "GATO" })).toBeInTheDocument();
    expect(within(selector).getByRole("option", { name: "AVE" })).toBeInTheDocument();
    expect(within(selector).getByRole("option", { name: "CONEJO" })).toBeInTheDocument();
    fireEvent.change(dialogo.getByLabelText("Nombre"), { target: { value: "Luna" } });
    fireEvent.change(selector, { target: { value: "AVE" } });
    fireEvent.click(dialogo.getByRole("button", { name: "Registrar mascota" }));
    await screen.findByText("Mascota registrada correctamente.");
    expect(peticiones[0]).toEqual(expect.objectContaining({ nombre: "Luna", especie: "AVE" }));

    restaurarApi();
    restaurarApi = simularApi((config) => {
      if (config.url === "/v1/mascotas" && config.method === "get") return [];
      if (config.url === "/v1/mascotas/especies") return [{ id: 1, codigo: "PERRO" }, { id: 4, codigo: "CONEJO" }];
    });
    abrir();
    await screen.findByText(/no tienes mascotas registradas/);
    fireEvent.click(screen.getByRole("button", { name: "Registrar mascota" }));
    const formularioSubset = within(await screen.findByRole("dialog"));
    const selectorSubset = formularioSubset.getByLabelText("Especie");
    expect(within(selectorSubset).getAllByRole("option")).toHaveLength(2);
    expect(within(selectorSubset).getByRole("option", { name: "PERRO" })).toBeInTheDocument();
    expect(within(selectorSubset).getByRole("option", { name: "CONEJO" })).toBeInTheDocument();
    expect(within(selectorSubset).queryByRole("option", { name: "GATO" })).not.toBeInTheDocument();
    expect(within(selectorSubset).queryByRole("option", { name: "AVE" })).not.toBeInTheDocument();
  });

  it("registra una mascota sin propietarioId ni version y no usa persistencia local", async () => {
    iniciarSesion();
    const peticiones = [];
    restaurarApi = simularApi((config) => {
      if (config.url === "/v1/mascotas" && config.method === "get") return [];
      if (config.url === "/v1/mascotas/especies") return especies;
      if (config.url === "/v1/mascotas" && config.method === "post") {
        const datos = JSON.parse(config.data);
        peticiones.push(datos);
        return { ...mascota, ...datos, id: 11 };
      }
    });
    abrir();
    await screen.findByText(/no tienes mascotas registradas/);
    fireEvent.click(screen.getByRole("button", { name: "Registrar mascota" }));
    const dialogo = within(await screen.findByRole("dialog"));
    fireEvent.change(dialogo.getByLabelText("Nombre"), { target: { value: "Luna" } });
    fireEvent.change(dialogo.getByLabelText("Especie"), { target: { value: "GATO" } });
    fireEvent.change(dialogo.getByLabelText("Peso (kg)"), { target: { value: "4.5" } });
    fireEvent.click(dialogo.getByRole("button", { name: "Registrar mascota" }));
    expect(await screen.findByText("Mascota registrada correctamente.")).toBeInTheDocument();
    expect(peticiones[0]).toEqual({
      nombre: "Luna", especie: "GATO", raza: null, sexo: "DESCONOCIDO",
      fechaNacimiento: null, pesoKg: 4.5, numeroMicrochip: null,
    });
    expect(peticiones[0]).not.toHaveProperty("propietarioId");
    expect(peticiones[0]).not.toHaveProperty("version");
    expect(localStorage.getItem("mascotas")).toBeNull();
  });

  it("valida campos obligatorios, peso y fecha futura sin perder el formulario", async () => {
    iniciarSesion();
    restaurarApi = simularApi(responderCatalogo({ lista: [] }));
    abrir();
    await screen.findByText(/no tienes mascotas registradas/);
    fireEvent.click(screen.getByRole("button", { name: "Registrar mascota" }));
    const dialogo = within(await screen.findByRole("dialog"));
    fireEvent.click(dialogo.getByRole("button", { name: "Registrar mascota" }));
    expect(dialogo.getAllByText("Este campo es obligatorio.")).toHaveLength(2);
    fireEvent.change(dialogo.getByLabelText("Nombre"), { target: { value: "Luna" } });
    fireEvent.change(dialogo.getByLabelText("Especie"), { target: { value: "GATO" } });
    fireEvent.change(dialogo.getByLabelText("Peso (kg)"), { target: { value: "0" } });
    fireEvent.click(dialogo.getByRole("button", { name: "Registrar mascota" }));
    expect(dialogo.getByText(/peso positivo/)).toBeInTheDocument();
    expect(dialogo.getByLabelText("Nombre")).toHaveValue("Luna");
  });

  it("muestra el detalle y edita enviando la version 0 sin propietarioId", async () => {
    iniciarSesion();
    const put = [];
    restaurarApi = simularApi((config) => {
      if (config.url === "/v1/mascotas") return [mascota];
      if (config.url === "/v1/mascotas/especies") return especies;
      if (config.url === "/v1/mascotas/10" && config.method === "get") return mascota;
      if (config.url === "/v1/mascotas/10" && config.method === "put") {
        put.push(JSON.parse(config.data));
        return { ...mascota, nombre: "Firulais actualizado" };
      }
    });
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Ver detalle" }));
    expect(await within(screen.getByRole("dialog")).findByText("ABC123")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const formulario = within(screen.getByRole("dialog"));
    fireEvent.change(formulario.getByLabelText("Nombre"), { target: { value: "Firulais actualizado" } });
    fireEvent.click(formulario.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByText("Mascota actualizada correctamente.")).toBeInTheDocument();
    expect(put[0]).toEqual(expect.objectContaining({ nombre: "Firulais actualizado", version: 0 }));
    expect(put[0]).not.toHaveProperty("propietarioId");
  });

  it("conserva los cambios locales ante conflictos de version y microchip", async () => {
    iniciarSesion();
    let conflictoMicrochip = false;
    restaurarApi = simularApi((config) => {
      if (config.url === "/v1/mascotas") return [mascota];
      if (config.url === "/v1/mascotas/especies") return especies;
      if (config.url === "/v1/mascotas/10" && config.method === "put") {
        if (conflictoMicrochip) throw falloApi(config, 409, "El número de microchip ya está registrado");
        throw falloApi(config, 409, "Los datos fueron modificados. Actualiza la mascota e intenta nuevamente");
      }
      if (config.url === "/v1/mascotas/10" && config.method === "get") return { ...mascota, nombre: "Nombre actual" };
    });
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Editar" }));
    let dialogo = within(screen.getByRole("dialog"));
    fireEvent.change(dialogo.getByLabelText("Nombre"), { target: { value: "Cambio local" } });
    fireEvent.click(dialogo.getByRole("button", { name: "Guardar cambios" }));
    expect(await dialogo.findByText(/datos fueron modificados/)).toBeInTheDocument();
    expect(dialogo.getByLabelText("Nombre")).toHaveValue("Cambio local");
    fireEvent.click(dialogo.getByRole("button", { name: "Consultar datos actuales" }));
    expect(await dialogo.findByRole("button", { name: "Reemplazar con datos actuales" })).toBeInTheDocument();
    fireEvent.click(dialogo.getByRole("button", { name: "Reemplazar con datos actuales" }));
    await waitFor(() => expect(screen.getByRole("dialog").querySelector("input")).toHaveValue("Nombre actual"));
    conflictoMicrochip = true;
    dialogo = within(screen.getByRole("dialog"));
    fireEvent.change(dialogo.getByLabelText("Número de microchip"), { target: { value: "DUPLICADO" } });
    fireEvent.click(dialogo.getByRole("button", { name: "Guardar cambios" }));
    expect(await dialogo.findByText(/microchip ya está registrado/)).toBeInTheDocument();
    expect(dialogo.getByLabelText("Número de microchip")).toHaveValue("DUPLICADO");
  });

  it("confirma la desactivación, pero cancelar no envía PATCH", async () => {
    iniciarSesion();
    let patches = 0;
    restaurarApi = simularApi((config) => {
      if (config.url === "/v1/mascotas") return [mascota];
      if (config.url === "/v1/mascotas/especies") return especies;
      if (config.url === "/v1/mascotas/10/desactivar") {
        patches += 1;
        return null;
      }
    });
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Desactivar" }));
    const confirmacion = within(screen.getByRole("dialog"));
    fireEvent.click(confirmacion.getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(patches).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "Desactivar" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Desactivar" }));
    expect(await screen.findByText(/Mascota desactivada/)).toBeInTheDocument();
    expect(patches).toBe(1);
    expect(screen.queryByText("Firulais")).not.toBeInTheDocument();
  });

  it("ignora una respuesta obsoleta del detalle", async () => {
    iniciarSesion();
    let resolver;
    const pendiente = new Promise((resolve) => { resolver = resolve; });
    restaurarApi = simularApi((config) => {
      if (config.url === "/v1/mascotas") return [mascota, { ...mascota, id: 11, nombre: "Luna" }];
      if (config.url === "/v1/mascotas/especies") return especies;
      if (config.url === "/v1/mascotas/10") return pendiente;
      if (config.url === "/v1/mascotas/11") return { ...mascota, id: 11, nombre: "Luna" };
    });
    abrir();
    const botones = await screen.findAllByRole("button", { name: "Ver detalle" });
    fireEvent.click(botones[0]);
    fireEvent.click(botones[1]);
    resolver({ ...mascota, nombre: "Respuesta obsoleta" });
    expect(await within(screen.getByRole("dialog")).findByText("Especie")).toBeInTheDocument();
    expect(within(screen.getByRole("dialog")).getAllByText("Luna")).toHaveLength(2);
    expect(within(screen.getByRole("dialog")).queryByText("Respuesta obsoleta")).not.toBeInTheDocument();
  });
});
