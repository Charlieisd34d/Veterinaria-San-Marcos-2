import { createContext, useContext, useState, useRef } from 'react';

const CarritoContext = createContext(null);
const CLAVE_CARRITO = 'carrito_san_marcos';

export function CarritoProvider({ children }) {
  const [estado, setEstado] = useState(() => {
    try {
      const datos = JSON.parse(
        localStorage.getItem(CLAVE_CARRITO) || "[]"
      );

      if (Array.isArray(datos)) {
        return { carrito: datos, pagosAplicados: [] };
      }

      return {
        carrito: Array.isArray(datos?.carrito)
          ? datos.carrito : [],
        pagosAplicados: Array.isArray(datos?.pagosAplicados)
          ? datos.pagosAplicados : []
      };
    } catch {
      return { carrito: [], pagosAplicados: [] };
    }
  });

  const estadoRef = useRef(estado);
  const { carrito } = estado;

  const actualizarEstado = (actualizacion) => {
    const siguiente = actualizacion(estadoRef.current);

    localStorage.setItem(
      CLAVE_CARRITO,
      JSON.stringify(
        siguiente.pagosAplicados.length === 0
          ? siguiente.carrito
          : siguiente
      )
    );

    estadoRef.current = siguiente;
    setEstado(siguiente);
  };

  const setCarrito = (actualizacion) => {
    actualizarEstado(prev => ({
      ...prev,
      carrito: typeof actualizacion === "function"
        ? actualizacion(prev.carrito)
        : actualizacion
    }));
  };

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

  const descontarProductosComprados = (detalles, clavePago) => {
    const cantidades = new Map();

    for (const detalle of detalles) {
      const id = String(detalle.productoId);
      const cantidad = Number(detalle.cantidad);

      if (!Number.isInteger(cantidad) || cantidad <= 0) continue;

      cantidades.set(id, (cantidades.get(id) || 0) + cantidad);
    }

    actualizarEstado(prev => {
      const clave = clavePago == null
        ? null : String(clavePago);

      if (clave && prev.pagosAplicados.includes(clave)) {
        return prev;
      }

      return {
        carrito: prev.carrito.map(item => ({
          ...item,
          cantidad: Math.max(
            0,
            item.cantidad -
              (cantidades.get(String(item.id)) || 0)
          )
        })).filter(item => item.cantidad > 0),

        pagosAplicados: clave
          ? [...prev.pagosAplicados, clave]
          : prev.pagosAplicados
      };
    });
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
        descontarProductosComprados,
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