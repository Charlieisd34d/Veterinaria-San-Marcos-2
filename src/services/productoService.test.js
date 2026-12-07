import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from './api';
import {
  listarProductos,
  crearProducto,
  actualizarProducto,
  eliminarProducto,
} from './productoService';

let adapterOriginal;

beforeEach(() => {
  adapterOriginal = api.defaults.adapter;
});

afterEach(() => {
  api.defaults.adapter = adapterOriginal;
  vi.restoreAllMocks();
});

describe('productoService', () => {
  it('lista productos desde el backend', async () => {
    api.defaults.adapter = async (config) => ({
      config,
      data: [{ id: 1, nombre: 'Collar', stock: 10, precio: 25000 }],
      status: 200,
      statusText: 'OK',
      headers: {},
    });

    const productos = await listarProductos('token');

    expect(productos).toEqual([{ id: 1, nombre: 'Collar', stock: 10, precio: 25000 }]);
  });

  it('crea un producto con id valido', async () => {
    let peticion;
    api.defaults.adapter = async (config) => {
      peticion = config;
      return {
        config,
        data: { id: 7, nombre: 'Collar anti pulgas', stock: 10, precio: 25000 },
        status: 200,
        statusText: 'OK',
        headers: {},
      };
    };

    const creado = await crearProducto({
      nombre: ' Collar anti pulgas ',
      categoria: ' Accesorios ',
      precio: '25000',
      stock: '10',
      descripcion: ' Collar para control de pulgas ',
      imagen: ' collar.jpg ',
    }, 'token');

    expect(creado).toMatchObject({ nombre: 'Collar anti pulgas', stock: 10, precio: 25000 });
    expect(creado.id).toBeGreaterThan(0);
    expect(JSON.parse(peticion.data)).toEqual({
      nombre: 'Collar anti pulgas',
      categoria: 'Accesorios',
      precio: 25000,
      stock: 10,
      descripcion: 'Collar para control de pulgas',
      imagen: 'collar.jpg',
    });
  });

  it('actualiza y elimina un producto', async () => {
    api.defaults.adapter = async (config) => ({
      config,
      data: config.method === 'delete' ? null : { id: 7, nombre: 'Shampoo', stock: 15, precio: 12000 },
      status: 200,
      statusText: 'OK',
      headers: {},
    });

    const actualizado = await actualizarProducto(7, {
      nombre: 'Shampoo',
      categoria: 'Higiene',
      precio: '12000',
      stock: '15',
      descripcion: '',
      imagen: '',
    }, 'token');
    await eliminarProducto(7, 'token');

    expect(actualizado).toMatchObject({ id: 7, stock: 15 });
  });
});
