# Veterinaria San Marcos

## 1. Información general

### Proyecto
Aplicación web para la gestión de servicios, productos, solicitudes y administración de una veterinaria.

### Equipo
- David Miranda - dav.mirandac@duocuc.cl
- Angela Anhuaman - an.anhuaman@duocuc.cl
- Almendra Gonzales - alm.gonzales@duocuc.cl

### Descripción del proyecto
El sistema consiste en una SPA (Single Page Application) desarrollada en React para gestionar la experiencia de cliente y administración de una veterinaria. La plataforma permite consultar servicios, ver productos, agregar elementos al carrito, autenticarse como administrador y gestionar la información interna del negocio mediante la API de usuarios y catálogo. Las citas se guardan en la API. Las fichas de clientes, los pedidos y el carrito conservan persistencia local.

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

Inicia primero el backend Spring Boot de la rama [test/solicitudes-api-evaluacion3](https://github.com/DavidMiranda816/Caso-DSY1104-Fullstack-Veterinaria-San-Marco-Backend/tree/test/solicitudes-api-evaluacion3).
El frontend usa una instancia de Axios con `VITE_API_URL` como URL base, siguiendo el [ejemplo de clase](https://github.com/ProfeMike-sudo/dsy1104-productos-react-axios#ejecutar-en-ubuntu-ec2).

En la instancia del frontend, copia `.env.example` a `.env.local` si aún no existe. Define la dirección de Spring Boot que puedas alcanzar desde tu navegador, con `/api` al final:

```dotenv
VITE_API_URL=http://IP_PUBLICA_BACKEND:8080/api
```

Si reenvías el puerto de Spring Boot a tu computador mediante SSH, usa `http://localhost:8080/api` o el puerto local que hayas asignado. Si abres el frontend por HTTPS, usa una URL HTTPS para la API.

En el backend, habilita CORS en Spring Security para el origen exacto desde el que abres el frontend, por ejemplo `http://localhost:5173` si usas un puerto reenviado. La configuración debe permitir `GET`, `POST`, `PUT`, `PATCH`, `DELETE` y las cabeceras `Content-Type` y `Authorization`. Si usas la IP pública de EC2, permite el acceso al puerto `8080` desde la IP pública de tu computador.

Inicia el frontend con `npm run dev` y abre la URL que indica Vite. Reinicia Vite al cambiar `.env.local`. Si publicas el frontend compilado, configura la variable antes de ejecutar `npm run build`.

Para verificar la conexión, inicia sesión y revisa en **Red** del navegador que el `POST` vaya a `http://IP_PUBLICA_BACKEND:8080/api/auth/login`. Si falla la solicitud previa `OPTIONS`, revisa que Spring Security acepte el origen del frontend.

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

El panel requiere una cuenta activa con rol `ADMIN`. Desde **Administración → Usuarios → Crear administrador**, la aplicación usa `POST /api/auth/admin/registro`. **Editar** consulta `GET /api/usuarios/{id}` y permite asignar `ADMIN`, `RECEPCIONISTA` o `CLIENTE`. El registro público crea cuentas con rol `CLIENTE`.

El catálogo requiere una sesión activa. `RECEPCIONISTA` entra a **Solicitudes** tras iniciar sesión y también puede consultar el catálogo. La gestión de usuarios y los cambios en productos y categorías requieren `ADMIN`.

El frontend lee el vencimiento `exp` del JWT para cerrar la sesión al expirar y consulta `GET /api/auth/me` al entrar al catálogo, a Mis citas o a una ruta administrativa. Si una petición autenticada responde `401`, se cierra la sesión que usó esa petición. El servidor valida el JWT y los permisos de cada operación.

### Integración de Solicitudes y catálogo

Configura `VITE_API_URL` con el sufijo `/api`. El cliente agrega `/v1` solo a productos, categorías y solicitudes. Autenticación y usuarios mantienen sus rutas bajo `/api`.

- `CLIENTE` solicita una cita desde **Servicios** y consulta sus propios folios en **Mis citas**. La fecha y hora se envían en formato ISO local. La API identifica al dueño a partir del token.
- `RECEPCIONISTA` y `ADMIN` pueden listar, consultar y gestionar el estado de las citas según las transiciones de la API. La eliminación de citas queda reservada a `ADMIN`.
- Si otro operador cambia el estado, un `409` muestra el mensaje de conflicto y vuelve a consultar el folio.
- Los pedidos del carrito se guardan en el navegador y el administrador los abre en su ruta de comprobante local. Las citas antiguas guardadas en el navegador se conservan allí y no aparecen en el historial de la API. Los productos locales tampoco se transfieren al catálogo de la API.


Para comprobar la integración con Spring Boot en ejecución:

1. Inicia sesión como cliente, agenda una cita desde **Servicios** y guarda el folio que aparece en el comprobante.
2. Entra con una cuenta `RECEPCIONISTA`, abre ese folio desde **Solicitudes**, confirma la cita y luego reprograma con una fecha y hora futuras. Verifica el cambio desde **Mis citas** con la cuenta cliente.
3. Comprueba que **Eliminar cita** aparece al abrir el folio como administrador. Para comprobar el `409`, abre una cita confirmada en dos sesiones de gestión, cancélala en una e intenta marcarla como completada desde la otra sin recargar. El frontend debe mostrar el conflicto y reflejar el estado cancelado.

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
- Solicitud de citas (/servicios): mascota, servicio, motivo y fecha y hora. La API identifica al dueño a partir de la sesión.
- Gestión de solicitudes (/admin/solicitudes): consulta de folios, cambio de estado y reprogramación de citas.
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
- Propósito: guardar fichas de clientes, pedidos y carrito.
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
- Axios conecta la autenticación, la administración de usuarios y el catálogo con la API Spring Boot.
- Los DTO preparan los cuerpos de las solicitudes en `src/dto`. Las páginas administran estado y errores y pasan los datos a los componentes por props.
- Las citas usan la API. Las fichas de clientes, los pedidos y el carrito usan persistencia local.

#### 3. Seguridad y acceso
- El frontend conserva el JWT de la sesión administrativa y envía la cabecera `Authorization: Bearer` en las operaciones protegidas.
- Spring Security verifica el JWT y el rol `ADMIN` en las rutas de administración de usuarios.

---

## 8. Observaciones finales

- La carpeta `coverage/` se ignora en Git para no enviarse al repositorio.

## 9. Material complementario

- Documentación adicional del proyecto: https://drive.google.com/drive/folders/1oSNjotZyatbSU6T7p3fspve0Uem-BSEX?usp=drive_link
