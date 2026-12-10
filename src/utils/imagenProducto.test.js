import { describe, it, expect } from 'vitest';
import { obtenerImagenProducto } from './imagenProducto';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
const BACKEND_URL = API_URL.replace(/\/api(?:\/v1)?\/?$/, '');

describe('obtenerImagenProducto', () => {
  it('retorna undefined si no recibe imagen', () => {
    expect(obtenerImagenProducto('')).toBeUndefined();
    expect(obtenerImagenProducto(null)).toBeUndefined();
    expect(obtenerImagenProducto(undefined)).toBeUndefined();
  });

  it('mantiene intactas las URLs externas http/https', () => {
    const url = 'https://ejemplo.com/foto.jpg';
    expect(obtenerImagenProducto(url)).toBe(url);
  });

  it('mantiene intactas las rutas locales', () => {
    expect(obtenerImagenProducto('/assets/logo.png')).toBe('/assets/logo.png');
  });

  it('resuelve las imagenes desde el backend', () => {
    expect(obtenerImagenProducto('me001.jpg'))
      .toBe(`${BACKEND_URL}/imagenes/productos/me001.jpg`);
  });

  it('resuelve las rutas de imagenes del backend', () => {
    expect(obtenerImagenProducto('/imagenes/productos/me022.jpg'))
      .toBe(`${BACKEND_URL}/imagenes/productos/me022.jpg`);
  });

  it('conserva las imagenes data URI', () => {
    const imagen = 'data:image/png;base64,AAAA';
    expect(obtenerImagenProducto(imagen)).toBe(imagen);
  });
});
