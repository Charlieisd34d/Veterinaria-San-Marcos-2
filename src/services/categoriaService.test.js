import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import api from './api';
import {
  listarCategorias,
  crearCategoria,
  actualizarCategoria,
  eliminarCategoria,
} from './categoriaService';

let adapterOriginal;

beforeEach(() => {
  adapterOriginal = api.defaults.adapter;
});

afterEach(() => {
  api.defaults.adapter = adapterOriginal;
});

describe('categoriaService', () => {
  it('lista categorias desde el backend', async () => {
    api.defaults.adapter = async (config) => ({
      config,
      data: [{ id: 1, nombre: 'Medicamentos' }],
      status: 200,
      statusText: 'OK',
      headers: {},
    });

    const categorias = await listarCategorias('token');

    expect(categorias).toEqual([{ id: 1, nombre: 'Medicamentos' }]);
  });

  it('crea una categoria con id valido', async () => {
    let peticion;
    api.defaults.adapter = async (config) => {
      peticion = config;
      return {
        config,
        data: { id: 7, nombre: 'Medicamentos' },
        status: 200,
        statusText: 'OK',
        headers: {},
      };
    };

    const nueva = await crearCategoria({ nombre: ' Medicamentos ', descripcion: ' Medicamentos y vacunas ' }, 'token');

    expect(nueva).toMatchObject({ nombre: 'Medicamentos' });
    expect(nueva.id).toBeGreaterThan(0);
    expect(JSON.parse(peticion.data)).toEqual({
      nombre: 'Medicamentos',
      descripcion: 'Medicamentos y vacunas',
    });
  });

  it('actualiza y elimina una categoria', async () => {
    api.defaults.adapter = async (config) => ({
      config,
      data: config.method === 'delete' ? null : { id: 7, nombre: 'Limpieza premium' },
      status: 200,
      statusText: 'OK',
      headers: {},
    });

    const actualizada = await actualizarCategoria(7, { nombre: 'Limpieza premium' }, 'token');
    await eliminarCategoria(7, 'token');

    expect(actualizada).toMatchObject({ id: 7, nombre: 'Limpieza premium' });
  });
});
