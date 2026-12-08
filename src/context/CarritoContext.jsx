import { createContext, useContext, useState, useEffect } from 'react';

const CarritoContext = createContext(null);
const CLAVE_CARRITO = 'carrito_san_marcos';

export function CarritoProvider({ children }) {
  const [carrito, setCarrito] = useState(() => {
    const guardado = localStorage.getItem(CLAVE_CARRITO);
    try { const datos = JSON.parse(guardado || '[]'); return Array.isArray(datos) ? datos : []; } catch { return []; }
  });

  useEffect(() => {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
  }, [carrito]);

  const agregarAlCarrito = (producto, cantidad = 1) => {
    if (!Number.isInteger(cantidad) || cantidad < 1 || (Number.isFinite(producto.stock) && producto.stock < 1)) return;
    setCarrito((prev) => {
      const existe = prev.find((item) => item.id === producto.id);
      if (existe) {
        return prev.map((item) =>
          item.id === producto.id
            ? { ...item, stock: producto.stock, cantidad: Math.min(item.cantidad + cantidad, Number.isFinite(producto.stock) ? producto.stock : 1000, 1000) }
            : item
        );
      }
      return [...prev, { ...producto, cantidad: Math.min(cantidad, Number.isFinite(producto.stock) ? producto.stock : 1000, 1000) }];
    });
  };

  const actualizarCantidad = (id, cantidad) => {
    if (cantidad <= 0) {
      eliminarDelCarrito(id);
      return;
    }
    setCarrito((prev) =>
      prev.map((item) => (item.id === id ? { ...item, cantidad: Math.min(cantidad, Number.isFinite(item.stock) ? Math.max(1, item.stock) : 1000, 1000) } : item))
    );
  };

  const eliminarDelCarrito = (id) => {
    setCarrito((prev) => prev.filter((item) => item.id !== id));
  };

  const vaciarCarrito = () => {
    setCarrito([]);
  };

  const totalProductos = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  const totalPrecio = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  return (
    <CarritoContext.Provider
      value={{
        carrito,
        agregarAlCarrito,
        actualizarCantidad,
        eliminarDelCarrito,
        vaciarCarrito,
        totalProductos,
        totalPrecio
      }}
    >
      {children}
    </CarritoContext.Provider>
  );
}

export function useCarrito() {
  const contexto = useContext(CarritoContext);
  if (!contexto) {
    throw new Error('useCarrito debe usarse dentro de un CarritoProvider');
  }
  return contexto;
}