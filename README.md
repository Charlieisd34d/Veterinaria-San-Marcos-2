# Veterinaria San Marcos

## 1. Información general

### Proyecto
Aplicación web para la gestión de servicios, productos, solicitudes y administración de una veterinaria.

### Equipo
- David Miranda
- Angela Anhuaman
- Almendra Gonzales

### Descripción del proyecto
El sistema consiste en una SPA (Single Page Application) desarrollada en React para gestionar la experiencia de cliente y administración de una veterinaria. La plataforma permite consultar servicios, ver productos, agregar elementos al carrito, autenticarse como administrador y gestionar la información interna del negocio mediante la API de usuarios, catálogo, citas y compras. Las fichas de clientes, los pedidos anteriores y el carrito conservan persistencia local.

---

## 2. Tecnologías utilizadas

- React
- Axios
- Vite
- Bootstrap 5
- Bootstrap Icons
- React Router DOM
- Vitest
- jsdom
- localStorage para persistencia simulada

---

## 3. Instalación y ejecución

### Requisitos previos
- Node.js 22.12 o superior
- npm

### Instalación
1. Clona el repositorio:

```bash
git clone https://github.com/Charlieisd34d/Veterinaria-San-Marcos-2.git
```

2. Accede a la carpeta del proyecto:

```bash
cd Veterinaria-San-Marcos-2
```

3. Instala las dependencias:

```bash
npm install
```

### Ejecución

Para el entorno local EFT, sigue la sección [Ejecución local](#ejecución-local). Para reproducir la configuración de despliegue documentada por el equipo, inicia primero el backend Spring Boot de la rama [main](https://github.com/DavidMiranda816/Caso-DSY1104-Fullstack-Veterinaria-San-Marco-Backend/tree/main).
El frontend usa una instancia de Axios con `VITE_API_URL` como URL base, siguiendo el [ejemplo de clase](https://github.com/ProfeMike-sudo/dsy1104-productos-react-axios#ejecutar-en-ubuntu-ec2).

En la raíz del frontend, crea `.env.local` si aún no existe. Define la dirección de Spring Boot que puedas alcanzar desde tu navegador, con `/api` al final:

```dotenv
VITE_API_URL=http://IP_PUBLICA_BACKEND:8080/api
```

Si reenvías el puerto de Spring Boot a tu computador mediante SSH, usa `http://localhost:8080/api` o el puerto local que hayas asignado. Si abres el frontend por HTTPS, usa una URL HTTPS para la API.

En el backend, habilita CORS en Spring Security para el origen exacto desde el que abres el frontend, por ejemplo `http://localhost:5173` si usas un puerto reenviado. La configuración debe permitir `GET`, `POST`, `PUT`, `PATCH`, `DELETE` y las cabeceras `Content-Type` y `Authorization`. Si usas la IP pública de EC2, permite el acceso al puerto `8080` desde la IP pública de tu computador.

Inicia el frontend con `npm run dev` y abre la URL que indica Vite. Reinicia Vite al cambiar `.env.local`. Si publicas el frontend compilado, configura la variable antes de ejecutar `npm run build`.

Para verificar la conexión, consulta `GET /api/v1/productos` desde la instancia del backend y luego desde el navegador. La API debe responder `200` con un arreglo JSON. Si responde en la instancia pero la conexión externa expira, comprueba la IP pública vigente y el acceso al puerto de Spring Boot. Si el navegador indica un error de CORS, revisa que `CORS_ALLOWED_ORIGINS` incluya el origen exacto del frontend.

---

## 4. Pruebas unitarias

El proyecto usa Vitest para probar servicios y utilidades, y React Testing Library con jsdom para verificar formularios, componentes y navegación. Las pruebas aíslan el almacenamiento local y simulan la API cuando es necesario.

### Ejecutar pruebas

```bash
npm test
```

### Ejecutar pruebas con cobertura

```bash
npm run test:coverage
```

Esto genera un reporte de cobertura en `coverage/`. El resumen de la entrega está en [Cobertura de pruebas EP2](docs/cobertura-ep2.md).

### Demostración de un fallo esperado

La prueba `src/utils/stock.demostracion.test.js` espera deliberadamente que un producto con 20 unidades sea crítico con un umbral de 15. El filtro devuelve una lista vacía y Vitest registra la aserción fallida como esperada mediante `it.fails`.

```bash
npm test -- src/utils/stock.demostracion.test.js
```

Para ver el error de aserción y la salida distinta de cero, cambia temporalmente `it.fails` por `it` en ese archivo, ejecuta el mismo comando y restaura `it.fails`.

---

## 5. Credenciales de acceso administrativo

Para probar el flujo público, abre `/registro`, crea una cuenta y luego ingresa con ese correo y contraseña en `/iniciar-sesion`.

La administración general requiere una cuenta activa con rol `ADMIN`. **Administración → Solicitudes** también está disponible para `RECEPCIONISTA`. Desde **Administración → Usuarios → Crear administrador**, la aplicación usa `POST /api/v1/auth/admin/registro`. **Editar** consulta `GET /api/v1/usuarios/{id}` y permite asignar `ADMIN`, `RECEPCIONISTA` o `CLIENTE`. El registro público crea cuentas con rol `CLIENTE`.

El listado y el detalle de productos se pueden consultar sin cuenta mediante `GET /api/v1/productos` y `GET /api/v1/productos/{id}`. Las categorías requieren una sesión vigente; su administración, la gestión de usuarios y los cambios en productos requieren `ADMIN`.

El frontend lee el vencimiento `exp` del JWT para cerrar la sesión al expirar y consulta `GET /api/v1/auth/me` al entrar a una ruta protegida. Si una petición autenticada responde `401`, se cierra la sesión que usó esa petición. El servidor valida el JWT y los permisos de cada operación.

### Contratos de integración para la Evaluación 3

La URL base de Axios termina en `/api`; los servicios usan rutas `/v1`. Autenticación, usuarios, catálogo, compras, solicitudes, reportes y productos críticos se consultan en el backend. Productos y categorías se leen de la base del backend, por lo que el catálogo de una base vacía aparecerá vacío. Los productos previos de `localStorage` no se transfieren de forma automática.

El frontend consulta y gestiona las citas en `/api/v1/solicitudes` y muestra los conflictos de cambio de estado (`409`). Las compras nuevas se registran en `/api/v1/compras`; el reporte administrativo consulta `/api/v1/reportes` y permite filtrar citas y compras por fecha. El inventario reportado siempre corresponde al estado actual, y los precios y totales de las compras nuevas se calculan en el backend.

El historial clínico de mascotas se consulta en la API. Las fichas locales de clientes y los pedidos históricos previos siguen usando almacenamiento local; el reporte del backend incluye las compras registradas por `/api/v1/compras`. Los mensajes del formulario de contacto también se conservan localmente.

### Persistencia en el navegador

| Clave | Datos | Motivo |
| --- | --- | --- |
| `admin_autenticado` | JWT y perfil mínimo de sesión | Mantiene la sesión del navegador; las rutas protegidas revalidan el usuario con `/api/v1/auth/me`. |
| `carrito_san_marcos` | Carrito pendiente | Estado temporal del usuario antes de confirmar la compra en el backend. |
| `clientes` | Fichas locales de clientes | Se conserva temporalmente: el backend no tiene endpoints para las fichas locales de clientes. |
| `solicitudes` | Pedidos históricos locales | Se conserva temporalmente: los pedidos históricos locales son independientes del historial de compras nuevas, disponible en la API. Las citas nuevas sí se consultan desde `/api/v1/solicitudes`. |
| `mensajes_contacto_veterinaria` | Mensajes del formulario de contacto | Se conserva temporalmente porque el backend no tiene un endpoint de contacto. |

Las cuentas, el catálogo, las categorías, las citas y las compras nuevas se persisten en el backend; no se guardan como registros locales. Las tres claves temporales (`clientes`, `solicitudes` y `mensajes_contacto_veterinaria`) podrán retirarse al implementar los endpoints correspondientes.

---

## 6. Estructura del proyecto

```bash
src/
├── components/
│   ├── atoms/
│   ├── molecules/
│   ├── organisms/
│   └── templates/
├── context/
├── dto/
├── data/
├── hooks/
├── pages/
├── services/
├── utils/
├── App.jsx
├── main.jsx
├── setupTests.js
├── index.css
└── ...
```

---

## 7. Especificación de interfaces del sistema

### 3.1 Requisitos comunes de las interfaces

Esta subsección describe de forma directa las entradas y salidas del sistema a través de sus interfaces de usuario y de software.

### 3.1.1 Interfaces de usuario

#### A. Entradas del sistema
- Autenticación (/iniciar-sesion): correo electrónico y contraseña.
- Solicitud de citas (/servicios): mascota, motivo y fecha/hora; la API obtiene el dueño desde el JWT.
- Gestión de solicitudes (/admin/solicitudes): consulta y cambio de estado de citas según rol.
- Catálogo y carrito (/productos, /carrito): filtros por categoría, cantidad y resumen de compra.

#### B. Salidas del sistema
- Navegación y alertas: redirección automática según el estado de autenticación y mensajes de error o confirmación.
- Estado de solicitudes: comprobante visual con estado y confirmación del proceso.
- Fichas y historial: visualización de datos de atención y seguimiento del paciente.
- Catálogo y carrito: desglose de productos con precios en CLP, subtotales y total final.

### 3.1.2 Interfaces de hardware

#### A. Interfaz con dispositivos táctiles móviles
- El sistema debe funcionar de forma adecuada en tablets y smartphones.
- Debe captar eventos táctiles para mejorar la interacción.
- Los componentes deben tener tamaños accesibles para una experiencia cómoda en pantallas pequeñas.
- La interfaz debe adaptarse automáticamente mediante media queries y diseño responsive.

#### B. Interfaz con estaciones de trabajo de escritorio
- El sistema debe funcionar en computadoras de escritorio con navegación web estándar.
- Debe estar optimizado para pantallas amplias, especialmente en vistas administrativas.
- La navegación y formularios deben ser compatibles con teclado y mouse.

#### C. Interfaces de impresión y periféricos opcionales
- El sistema debe permitir una mejor visualización del contenido para impresión, cuando sea pertinente.
- La estructura visual puede adaptarse a impresión sin mostrar elementos de navegación no necesarios.

### 3.1.3 Interfaces de software

El sistema de Veterinaria San Marcos se integra con tecnologías de software que permiten su funcionamiento principal:

#### 1. Navegadores web modernos
- Descripción: navegadores como Chrome, Edge o Firefox.
- Propósito: ejecutar la SPA React y gestionar la interacción del usuario.
- Formato: HTML5, CSS3, JavaScript y React.

#### 2. LocalStorage del navegador
- Descripción: almacenamiento local del navegador para simular persistencia de datos.
- Propósito: guardar pedidos anteriores, fichas de clientes y el carrito.
- Formato: JSON almacenado en el navegador.

#### 3. React Router DOM
- Descripción: librería para la gestión de rutas internas.
- Propósito: controlar navegación entre páginas públicas y administrativas.
- Formato: rutas como `/`, `/productos`, `/carrito`, `/admin`, `/iniciar-sesion`.

### 3.1.4 Interfaces de comunicación

#### 1. Entorno de desarrollo local
- El proyecto se ejecuta localmente mediante Vite.
- Puerto principal: 5173.
- Protocolo: HTTP local del entorno de desarrollo.

#### 2. Arquitectura de intercambio de datos
- Axios conecta autenticación, administración de usuarios, catálogo, citas, compras y reportes con la API Spring Boot en rutas `/api/v1`.
- Los DTO preparan los cuerpos de las solicitudes en `src/dto`. Las páginas administran estado y errores y pasan los datos a los componentes por props.
- Las fichas locales de clientes, pedidos históricos previos, mensajes de contacto y el carrito usan persistencia local. Las mascotas y su historial clínico se consultan desde la API.

#### 3. Seguridad y acceso
- El frontend conserva el JWT de la sesión y envía la cabecera `Authorization: Bearer` en las operaciones protegidas.
- Spring Security verifica el JWT y el rol `ADMIN` en las rutas de administración de usuarios.

---

## 8. Observaciones finales

- La carpeta `coverage/` se ignora en Git para no enviarse al repositorio.

## 9. Material complementario

- Documentación adicional del proyecto: https://drive.google.com/drive/folders/1oSNjotZyatbSU6T7p3fspve0Uem-BSEX?usp=drive_link

## 10. Funcionalidades EFT y validación local

### Ejecución local

Con el backend EFT ejecutándose en `127.0.0.1:8080` y CORS habilitado para `http://127.0.0.1:5173`, crea `.env.local` si aún no existe. Este archivo está ignorado por Git.

```dotenv
VITE_API_URL=http://localhost:8080/api
```

Desde la raíz del frontend y con las dependencias instaladas:

```powershell
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Abre `http://127.0.0.1:5173`. El valor de `VITE_API_URL` termina en `/api`; los servicios usan el cliente Axios existente y agregan rutas `/v1`. Reinicia Vite después de cambiar la variable. Prueba el catálogo con `GET http://localhost:8080/api/v1/servicios`. La API documenta los contratos en `http://localhost:8080/swagger-ui/index.html` y `/v3/api-docs`. El README del backend describe el arranque local, las variables y las migraciones V9–V14 de citas y clínica, y V15–V19 de la integración EFT posterior.

### Flujos y permisos

| Quién | Pantallas | Funcionalidad |
| --- | --- | --- |
| Público | `/contacto`, `/blog`, `/servicios` | Formulario con validación y confirmación local; mapa Leaflet con marcador, desplazamiento y zoom, teselas OpenStreetMap y enlace de Google Maps. Lista y detalle de blogs. Catálogo de 31 servicios de la API con búsqueda, filtros, precio y duración. Los 5 que requieren coordinación llevan a Contacto. |
| CLIENTE | `/mis-mascotas`, `/reservar-cita`, `/historial-citas` y `/historial-citas/:id` | Alta, edición y desactivación lógica de mascotas propias. Reserva con mascota, servicio y disponibilidad real. El servidor revalida el horario al guardar; un horario ocupado devuelve `409`. Historial y comprobantes propios, incluidas las citas canceladas. El servicio elegido se conserva si el cliente llega a la reserva desde el catálogo e inicia sesión. |
| CLIENTE | `/mis-mascotas/:id/historial` y `/avisos-vacunacion` | Consulta de atenciones, diagnósticos, tratamientos, próximos controles, medicamentos, vacunas y avisos propios. Se distinguen registros vigentes y anulados. |
| RECEPCIONISTA y ADMIN | `/admin/solicitudes`, `/admin/solicitudes/:id`, `/admin/historial-clinico` y `/admin/avisos-vacunacion` | Consulta de solicitudes y confirmación, reprogramación, finalización o cancelación según el estado. Atención clínica con o sin cita, registro de diagnóstico y tratamiento, alta, corrección y anulación lógica de medicamentos y vacunas. Consulta de avisos del personal. |

`ADMIN` gestiona usuarios; `RECEPCIONISTA` no accede a esa administración. El cliente consulta solo sus registros y carece de permisos de escritura clínica. La interfaz revalida la sesión y el backend verifica cada operación y la propiedad del registro.

### Pruebas y límites

Para ejecutar las regresiones de inicio de sesión y gestión clínica:

```powershell
npm.cmd test -- src/pages/PaginaInicioSesion.test.jsx src/pages/PaginaGestionClinica.test.jsx
npm.cmd run build
```

Se aprobaron 14 pruebas de esos dos archivos y la compilación de Vite. El E2E local usó tres roles sintéticos, API real y navegador en anchos de 360, 768 y 1280 px. Cubrió contacto, blogs, catálogo, mascotas, agenda, comprobantes, clínica, avisos y permisos. La comprobación externa posterior verificó teselas OpenStreetMap y apertura del enlace de indicaciones en Google Maps.

El formulario de contacto guarda los mensajes en `localStorage` del navegador y no envía correos. Las teselas y las indicaciones dependen de servicios públicos externos. La dirección del mapa es una referencia académica. El informe E2E se limita a las funcionalidades descritas y probadas en esta sección.


## 11. Mercado Pago y carrito (ambiente de pruebas)

Con ambos repositorios actualizados desde main, configura el backend según su README y usa una base de datos dedicada a pruebas. Conserva la URL de Axios existente en `.env.local` y agrega:

```dotenv
VITE_MERCADO_PAGO_ENABLED=true
```

En Ubuntu también puedes ejecutar `VITE_MERCADO_PAGO_ENABLED=true npm run dev`. Reinicia Vite tras cambiar variables; para un despliegue compilado, configura la variable antes de `npm run build`. La opción está deshabilitada por defecto. No coloques el Access Token de Mercado Pago en el frontend.

### Arquitectura y contratos

`PaginaCarrito.jsx` delega en `useCompra.js`, que utiliza `useMercadoPago.js`. Los hooks consumen `compraService.js`, que utiliza la instancia Axios de `api.js` con URL base terminada en /api y JWT Bearer. Los componentes de Atomic Design presentan el estado y reciben callbacks. CarritoContext conserva el carrito local y descuenta las cantidades pagadas tras la confirmación del servidor.

| Método | Ruta relativa a /api | Operación |
| --- | --- | --- |
| POST | /v1/compras/mercado-pago | Crear orden |
| GET | /v1/compras/mercado-pago/{compraId} | Consultar pago |
| POST | /v1/compras/mercado-pago/{compraId}/cancelar | Cancelar pago pendiente |
| GET | /v1/compras/mis-compras | Historial propio |
| GET | /v1/compras/{id} | Detalle propio |

### Demostración

1. Inicia sesión como CLIENTE, agrega productos y selecciona Mercado Pago.
2. Continúa la compra y abre Pagar con Mercado Pago. El carrito se conserva mientras el pago está pendiente.
3. Usa exclusivamente la cuenta de comprador de prueba, distinta de la cuenta vendedora. Solicita las credenciales al responsable por un canal privado.
4. Tarjeta simulada Mastercard: 5416 7526 0258 2580, titular APRO, vencimiento 11/30, CVV 123, documento 123456789 (Otro si corresponde), una cuota.
5. Regresa al carrito y pulsa Verificar estado del pago. Comprueba PAGADO, el total oficial y el historial en Mis compras. Si cancelas antes de pagar, el carrito se conserva y el backend libera el stock al confirmar la cancelación.

La API valida sesión, propiedad, cantidades, stock y precio oficial. La clave de solicitud permite reintentos de la misma compra. No se considera pagada una orden solo por regresar del checkout. Swagger: /swagger-ui/index.html en el backend. Ejecuta `npm test` y `npm run build`. Antes del merge se registraron 237 pruebas aprobadas y un fallo esperado, además de una compra simulada de $7.800. La ejecución posterior al merge debe verificarse. No usar pagos reales; quedan pendientes mejoras de concurrencia entre pestañas y notificaciones webhook para producción.
