const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

const BACKEND_URL = API_URL.replace(/\/api(?:\/v1)?\/?$/, '');

export function obtenerImagenProducto(imagen) {
  if (!imagen) return undefined;

  if (imagen.startsWith('/imagenes/productos/')) {
    return `${BACKEND_URL}${imagen}`;
  }

  if (imagen.startsWith('http') || imagen.startsWith('/') || imagen.startsWith('data:')) {
    return imagen;
  }

  return `${BACKEND_URL}/imagenes/productos/${encodeURIComponent(imagen)}`;
}

export default obtenerImagenProducto;
