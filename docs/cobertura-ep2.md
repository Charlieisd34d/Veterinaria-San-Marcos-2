# Cobertura de pruebas EP2

La medición se obtuvo con `npm run test:coverage` usando Vitest, jsdom y V8. El reporte HTML reproducible queda en `coverage/index.html`.

Estos porcentajes y el conteo de pruebas corresponden al estado previo a la integración actual; deben regenerarse antes de usarse como cobertura vigente.

| Métrica | Cobertura |
| --- | ---: |
| Sentencias | 69,78 % |
| Ramas | 62,21 % |
| Funciones | 72,08 % |
| Líneas | 71,50 % |

La ejecución incluyó 16 archivos, con 51 pruebas aprobadas y un fallo esperado. La medición incluye el enrutador en `src/App.jsx`.

- Sesión y registro con respuestas simuladas de la API, cierre de sesión y acceso según rol.
- Catálogo, cantidad de producto, registro del pedido, reintento tras fallo de almacenamiento y comprobante administrativo.
- Apertura de artículos y envío del formulario de contacto con fallo de guardado y reintento.
- Registro y gestión de citas, comprobantes en Solicitudes y Mis citas, folios inexistentes y aislamiento entre cuentas.
- Conteo de ítems críticos en el resumen y comparación con las filas del módulo.
