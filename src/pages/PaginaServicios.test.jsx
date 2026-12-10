import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "../App";
import { falloApi, simularApi } from "../test/simularApi";

const servicios = [
  { id: 1, codigo: "CONS-GEN", nombre: "Consulta general", categoria: "Consulta", especies: ["Perro", "Gato"], duracionMinutos: 30, precio: 25000, observaciones: "Evaluación integral", activo: true },
  { id: 2, codigo: "VAC-FEL", nombre: "Vacunación felina", categoria: "Preventivo", especies: ["Gato"], duracionMinutos: 20, precio: 18000, observaciones: "Esquema anual", activo: true },
  { id: 3, codigo: "OLD", nombre: "Servicio inactivo", categoria: "Consulta", especies: ["Perro"], duracionMinutos: 15, precio: 1000, activo: false },
];

function abrir() {
  window.history.replaceState(null, "", "/servicios");
  render(<App />);
}

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

describe("catálogo de servicios", () => {
  it("carga solo servicios activos, busca y filtra sin recargar", async () => {
    const restaurar = simularApi(({ url }) => {
      if (url === "/v1/servicios") return servicios;
    });
    abrir();

    expect(await screen.findByText("Consulta general")).toBeInTheDocument();
    expect(screen.queryByText("Servicio inactivo")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Buscar por nombre o código"), { target: { value: "VAC-FEL" } });
    expect(screen.queryByText("Consulta general")).not.toBeInTheDocument();
    expect(screen.getByText("Vacunación felina")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Especie"), { target: { value: "Perro" } });
    expect(screen.getByText("No encontramos servicios con esos criterios.")).toBeInTheDocument();
    restaurar();
  });

  it("carga el detalle desde el endpoint individual", async () => {
    const restaurar = simularApi(({ url }) => {
      if (url === "/v1/servicios") return servicios.slice(0, 1);
      if (url === "/v1/servicios/1") return servicios[0];
    });
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Ver detalle" }));
    expect(await screen.findByText("Evaluación integral")).toBeInTheDocument();
    expect(screen.getByText("CONS-GEN")).toBeInTheDocument();
    restaurar();
  });

  it("restablece todos los filtros sin repetir la petición del catálogo", async () => {
    let peticiones = 0;
    const restaurar = simularApi(({ url }) => {
      if (url === "/v1/servicios") {
        peticiones += 1;
        return servicios;
      }
    });
    abrir();
    await screen.findByText("Consulta general");
    fireEvent.change(screen.getByLabelText("Buscar por nombre o código"), { target: { value: "VAC" } });
    fireEvent.change(screen.getByLabelText("Categoría"), { target: { value: "Preventivo" } });
    fireEvent.change(screen.getByLabelText("Especie"), { target: { value: "Gato" } });
    fireEvent.click(screen.getByRole("button", { name: "Restablecer filtros" }));
    expect(screen.getByLabelText("Buscar por nombre o código")).toHaveValue("");
    expect(screen.getByLabelText("Categoría")).toHaveValue("");
    expect(screen.getByLabelText("Especie")).toHaveValue("");
    expect(screen.getByText("Consulta general")).toBeInTheDocument();
    expect(peticiones).toBe(1);
    restaurar();
  });

  it("permite cerrar una carga pendiente e ignora su respuesta tardía", async () => {
    let resolverPrimera;
    const respuestaPendiente = new Promise((resolver) => { resolverPrimera = resolver; });
    const restaurar = simularApi(({ url }) => {
      if (url === "/v1/servicios") return servicios.slice(0, 1);
      if (url === "/v1/servicios/1") return respuestaPendiente;
    });
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Ver detalle" }));
    expect(await screen.findByText("Cargando detalle…")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    resolverPrimera(servicios[0]);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    restaurar();
  });

  it("no permite que una respuesta anterior sobrescriba el servicio seleccionado después", async () => {
    let resolverPrimera;
    let resolverSegunda;
    const primera = new Promise((resolver) => { resolverPrimera = resolver; });
    const segunda = new Promise((resolver) => { resolverSegunda = resolver; });
    const restaurar = simularApi(({ url }) => {
      if (url === "/v1/servicios") return servicios.slice(0, 2);
      if (url === "/v1/servicios/1") return primera;
      if (url === "/v1/servicios/2") return segunda;
    });
    abrir();
    const botones = await screen.findAllByRole("button", { name: "Ver detalle" });
    fireEvent.click(botones[0]);
    fireEvent.click(botones[1]);
    resolverPrimera(servicios[0]);
    await waitFor(() => expect(within(screen.getByRole("dialog")).queryByText("Consulta general")).not.toBeInTheDocument());
    resolverSegunda(servicios[1]);
    expect(await within(screen.getByRole("dialog")).findByText("Vacunación felina")).toBeInTheDocument();
    restaurar();
  });

  it("formatea precios CLP y duraciones legibles sin alterar los minutos originales", async () => {
    const hospitalizacion = { ...servicios[0], id: 4, codigo: "HOSP-24", nombre: "Hospitalización", duracionMinutos: 1440, precio: 125000 };
    const restaurar = simularApi(({ url }) => {
      if (url === "/v1/servicios") return [
        { ...servicios[0], duracionMinutos: 30 },
        { ...servicios[0], id: 5, codigo: "CTRL-60", nombre: "Control de una hora", duracionMinutos: 60, precio: 10000 },
        { ...servicios[0], id: 6, codigo: "CTRL-90", nombre: "Control extendido", duracionMinutos: 90, precio: 15000 },
        hospitalizacion,
      ];
    });
    abrir();
    expect(await screen.findByText("30 minutos")).toBeInTheDocument();
    expect(screen.getByText("1 hora")).toBeInTheDocument();
    expect(screen.getByText("1 hora y 30 minutos")).toBeInTheDocument();
    expect(screen.getByText("24 horas")).toBeInTheDocument();
    expect(screen.getByText("$125.000")).toBeInTheDocument();
    restaurar();
  });

  it("muestra error, no usa datos estáticos y permite reintentar", async () => {
    let intentos = 0;
    const restaurar = simularApi(({ url, ...config }) => {
      if (url !== "/v1/servicios") return undefined;
      intentos += 1;
      if (intentos === 1) throw falloApi({ ...config, url }, 503, "Servicio no disponible");
      return servicios.slice(0, 1);
    });
    abrir();
    expect(await screen.findByRole("alert")).toHaveTextContent("Servicio no disponible");
    expect(screen.queryByText("Consulta general")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Consulta general")).toBeInTheDocument();
    await waitFor(() => expect(intentos).toBe(2));
    restaurar();
  });

  it("muestra catálogo vacío cuando la API devuelve una lista vacía", async () => {
    const restaurar = simularApi(({ url }) => url === "/v1/servicios" ? [] : undefined);
    abrir();
    expect(await screen.findByText("No hay servicios disponibles.")).toBeInTheDocument();
    expect(within(screen.getByLabelText("Filtros del catálogo")).getByLabelText("Categoría")).toBeInTheDocument();
    restaurar();
  });
});
