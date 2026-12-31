# Peluquería "Lalo Segovia" — Monorepo Frontend

[![CI](https://github.com/eduardoandr3s/peluqueria_citas_frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/eduardoandr3s/peluqueria_citas_frontend/actions/workflows/ci.yml)

[🇬🇧 English](README.md) | 🇪🇸 Español

Monorepo frontend de un sistema de gestión de citas para una peluquería: un **panel de administración** (Angular) y una **app móvil para clientes** (Ionic + Capacitor) que comparten modelos y servicios HTTP a través de una librería común. Consume la API REST del backend [peluqueria_citas](https://github.com/eduardoandr3s/peluqueria_citas).

## Demo en producción

| Aplicación | URL |
|-----------|-----|
| Panel de administración | https://peluqueria-citas-prod.web.app |
| App de clientes (versión web) | https://peluqueria-citas-app.web.app |

> El backend corre en el tier gratuito de Render y **se duerme tras 15 minutos de inactividad**: la primera petición puede tardar ~30-60 segundos. Stripe está en **modo test** — usa la tarjeta `4242 4242 4242 4242` con cualquier fecha futura y CVC. Puedes registrar una cuenta nueva directamente desde la app de clientes.

## Tecnologías

* **Angular 21** — el admin funciona **zoneless** (sin `zone.js`, change detection basada en signals); ambas apps usan signals en todas partes
* **Tailwind CSS v4** (estilos del admin, sin librería de componentes)
* **Ionic 8 + Capacitor 8** (app móvil de clientes, lista para empaquetar para Android)
* **Stripe.js / Payment Element** (pago con tarjeta en la app móvil)
* **Capacitor Native Biometric + Preferences** (login biométrico con almacenamiento seguro de tokens)
* **Capacitor Camera** (foto de perfil desde la cámara o la galería, con gestión de permisos)
* **Capacitor Filesystem + Share** (guardar el recibo en PDF y abrirlo con la hoja de compartir del sistema)
* **Redimensionado de imágenes en el cliente** (`packages/core/src/utils/imagen.ts`, con `createImageBitmap` + canvas) para que una foto de móvil entre en el límite de 2 MB del backend sin gastar CPU del servidor
* **npm workspaces** (monorepo: admin + `packages/core` + `mobile`)
* **Vitest** (tests unitarios, 809 en total)
* **GitHub Actions** (CI: tests + builds de producción de ambas apps en cada push y pull request)
* **Firebase Hosting** (despliegue multi-site)

## Estructura

```
peluqueria_citas_frontend/
├── src/                       # App admin (Angular 21 zoneless + Tailwind v4)
│   ├── app/features/
│   │   ├── auth/              # Login, recuperación y reset de contraseña
│   │   ├── bloqueos/          # Días cerrados (festivos y cierres puntuales)
│   │   ├── citas/             # Gestión de citas (calendario, pagos, selector de peluquero)
│   │   ├── dashboard/         # Dashboard de estadísticas (gráficas solo con CSS)
│   │   ├── galeria/           # Galería de trabajos: subida múltiple, orden y títulos
│   │   ├── inicio/           # Redirector de entrada: cada rol a su pantalla
│   │   ├── peluqueros/        # Peluqueros: ficha, comisión y cuenta vinculada
│   │   ├── produccion/        # Producción y comisión (la propia, o la de la plantilla)
│   │   ├── perfil/            # "Mi perfil": datos propios y foto de perfil
│   │   ├── servicios/         # CRUD del catálogo de servicios (incluido el modal de foto)
│   │   └── usuarios/          # Gestión de usuarios (roles, búsqueda, reactivación)
│   └── app/shared/
│       ├── cita-detalle/      # Detalle de cita, se abre desde el dashboard
│       ├── date-picker/       # Rejilla de mes que deshabilita los días cerrados
│       └── lista-modal/       # Modal de listado con buscador y scroll incremental
├── mobile/                    # App clientes (Ionic 8 + Angular + Capacitor)
│   ├── assets/                # Fuentes del icono + LEEME.md (cómo regenerarlo)
│   ├── scripts/               # Composición del icono y optimización de los PNG
│   └── src/app/
│       ├── agendar/           # Reserva: selección de servicio, fecha, peluquero y hueco
│       ├── auth/              # Login / registro / recuperación de contraseña
│       ├── asistente/         # Chat con el asistente (también accesible sin sesión)
│       ├── contacto/          # Dirección, teléfono y email del salón
│       ├── core/              # Login biométrico, almacenamiento seguro de tokens y cámara
│       ├── equipo/            # El equipo con su CV público: quién es quién antes de agendar
│       ├── galeria/           # Escaparate de trabajos: rejilla de miniaturas y visor
│       ├── mis-citas/         # Historial de citas con badges de estado y pago
│       ├── pago/              # Checkout con Stripe Payment Element y polling
│       ├── perfil/            # Perfil, foto de perfil y ajustes de biometría
│       └── servicios/         # Catálogo de servicios con fotos
├── packages/core/             # @peluqueria/core — librería compartida
│   └── src/
│       ├── models/            # Interfaces: Cita, Servicio, Usuario, Pago, Peluquero, DiaBloqueado, Estadisticas, GaleriaFoto
│       ├── services/          # Servicios HTTP de cada recurso de la API + token storage
│       ├── utils/             # Fechas ISO, redimensionado de imágenes, formato de importes y descargas
│       ├── auth.guard.ts      # Guard de rutas
│       └── jwt.interceptor.ts # Adjunta el JWT y gestiona el refresh
└── package.json               # npm workspaces (packages/*, mobile)
```

## Aplicaciones

### Panel de administración (`src/`)

Panel de gestión para el dueño de la peluquería:

* Gestión de citas: calendario con filtros, paginación, agendado/reprogramación con **slots de disponibilidad en vivo** y **selector de peluquero** opcional
* **Cierre de cita** (realizada / no asistió / anulada) con observaciones y un «ya he avisado al cliente». Va por un endpoint propio y no por el PUT de siempre: cerrar congela en la cita el importe y la comisión, y el PUT responde 400 a esos estados para que no queden citas realizadas sin precio congelado. Al marcar realizada una cita sin pago registrado **avisa de que no sumará en la producción** hasta que se cobre — en el momento en que aún se puede hacer algo
* **Producción y comisión**: lo vendido, lo cobrado y la comisión por peluquero, con desglose por servicio y por mes y comparativa de toda la plantilla. Solo suma lo **realizado y cobrado**; lo realizado y sin cobrar sale aparte para que no se pierda de vista
* **Rol `PELUQUERO`**: entra al mismo panel con su agenda y su producción, y sin nada de administración. El menú, los botones y hasta las peticiones cambian con el rol: siendo peluquero no se pide la lista de usuarios, que es de ADMIN, porque ese 403 dentro del `forkJoin` de la pantalla se llevaría por delante también las citas
* Pagos: pagos manuales (efectivo/transferencia), estado del pago Stripe, reembolsos
* **Dashboard de estadísticas**: citas por estado, ingresos por método de pago, top servicios y clientes nuevos, con selector de rango (mes / últimos 30 días / año) — gráficas hechas con `div` + Tailwind, sin librería de charts, manteniendo la app zoneless
* CRUD de servicios y usuarios (búsqueda, soft delete y reactivación). **El rol se elige en un desplegable dentro de «Editar»** y en el listado solo se lee: mientras fue un interruptor de «hacer/quitar admin» pintaba a un peluquero como si fuera administrador. El desplegable explica qué puede hacer cada rol, avisa de que el cambio cierra las sesiones abiertas de esa cuenta, y está deshabilitado sobre la propia — que es la forma tonta de quedarse fuera del panel. El rol no viaja en el `PUT` del usuario: tiene su propio endpoint porque invalida sus tokens, así que se manda aparte y solo si ha cambiado
* **Peluqueros**: además del CRUD, el **porcentaje de comisión** con **excepciones por servicio** (un tinte no comisiona como un corte) y la **cuenta vinculada** con la que el profesional entra al panel. La pantalla no ofrece vincular una cuenta de cliente: el backend lo rechaza, y sin el rol el dueño de esa ficha no vería ni una cita
* **Días cerrados**: bloquear un festivo o un cierre puntual (con motivo) y desbloquearlo. Los días cerrados —domingos incluidos— se pintan **no seleccionables** en el calendario de agendar, así que ya no se puede elegir un día sin horas disponibles
* **Fotos de catálogo**: subir, sustituir o borrar la foto de cada servicio desde un modal, redimensionada en el navegador antes de subirla
* **CV público del peluquero**, en dos sitios y con **un solo formulario** compartido: la pestaña «CV público» de la ficha (para el administrador, sobre cualquier profesional) y el bloque «Mi CV público» de «Mi perfil» (para el peluquero, con el permiso `PERFIL_CV_EDITAR`). Duplicarlo garantizaría que un día divergieran, y con ellos qué cuenta como una especialidad válida. Las especialidades se añaden de una en una como etiquetas y se avisa **antes de gastar una petición** de las dos cosas que el servidor rechaza: una coma dentro de una etiqueta (es el separador con el que se guardan) y la misma etiqueta repetida. **Un campo vacío borra**, porque el bloque se reemplaza entero: es la única forma de quitar una presentación que ya no vale. La foto va en su propia petición y se guarda al elegirla, no al pulsar «Guardar CV»: mezclarlas obligaría a volver a subir la imagen cada vez que se corrige una coma. El **orden en «Equipo»** va en la ficha y no en el CV, porque colocarse primero desplaza a los compañeros
* **El negocio** (bajo «Configuración»): cómo se llama esta peluquería, cómo se la localiza, qué logo y qué color de marca usa, y **a qué horas abre**. El horario vivía en la configuración del servidor y el nombre y el teléfono estaban escritos en el código de la app móvil: cambiarlos era tocar el despliegue y reiniciar, o recompilar y reinstalar la APK. El horario de aquí es el **fijo semanal** (hora de apertura, hora de cierre y días en los que no se abre nunca); los festivos y los cierres de un día concreto siguen siendo «Días cerrados», que van por fecha. Lo que **no** está aquí porque es de la instalación y no del negocio: el remitente de los correos y las claves de Stripe.
* **Módulos** (bajo «Configuración»): qué hace esta peluquería. Son nueve: comisiones, pagos con sus tres medios, galería, CV del equipo, producción y recordatorios por correo. Un módulo apagado **desaparece para todos, administradores incluidos** —esa es la diferencia con un permiso, que solo estrecha lo que puede un rol— y el backend responde 409 y no 403: no es «tú no puedes», es que aquí eso no existe. Los medios de pago cuelgan de «Pagos»: apagar el padre los apaga, y apagarlos todos apaga el padre, porque un cobro «encendido» sin ninguna forma de cobrar sería una pantalla que miente. Antes de guardar se dice **qué se pierde**: apagar los pagos cambia lo que significa la producción (pasa a contar las citas realizadas aunque no consten cobradas), y eso no se puede descubrir después mirando un total a cero. No borra nada: los porcentajes y el histórico congelado se quedan donde están. Y los **perfiles de arranque**, que dejan preparado el juego de módulos de una peluquería que acaba de entrar en vez de ir apagando uno a uno: un perfil describe el estado completo —lo que no está en él se apaga— y la pantalla enseña antes la lista de lo que se va a apagar, porque no puede quedar a un solo clic.
* **Galería de trabajos** (bajo «Configuración»): la pantalla es de la plantilla, no solo del administrador. Cada foto dice **de quién es** —«Subida por ti», por su nombre, o «De la peluquería» si no tiene dueño— y lo que se ofrece encima depende de los permisos del rol: subir, editar y borrar **las suyas**, tocar las de otro, y reordenar, que va aparte porque mover una foto renumera la rejilla de todos. Un ADMIN toca cualquiera. Ocultar un botón no es seguridad: quien decide es el backend, que compara ids y no nombres. Además: subida de **varias fotos a la vez**, títulos editables y orden manual con ↑/↓ —dos botones en vez de *drag and drop*: es el 90 % del valor con el 10 % del código—. De cada fichero se generan **dos tamaños en el navegador**, la imagen y una miniatura, y se suben en el mismo multipart: el servidor tiene 0,1 CPU en producción. Las subidas van **en serie**, porque el orden en que se guardan es el orden en que los clientes las verán. Mover una foto **renumera la rejilla** y solo manda al servidor lo que cambia de posición; intercambiar los dos `orden` sería una petición menos pero no movería nada si las dos fotos comparten número
* Pantalla **"Mi perfil"** con los datos propios y la foto de perfil, más el avatar real en la cabecera. En el listado de usuarios **no** se pintan avatares a propósito: la URL firmada se pide solo al abrir la ficha de un usuario, así que recorrer el listado no cuesta ninguna firma
* **Recibo en PDF** de cada pago desde el desglose de ingresos. El fichero se pide con `HttpClient` como blob y no con un `<a href>` normal: el endpoint exige el JWT, que lo pone el interceptor, así que un enlace directo recibiría un 401
* Login con JWT + refresh tokens con rotación, recuperación de contraseña

### App móvil de clientes (`mobile/`)

App Ionic para los clientes de la peluquería:

* Registro, login y recuperación de contraseña
* Flujo de reserva: elegir servicio, fecha, opcionalmente **peluquero** ("Cualquiera" por defecto) y un hueco libre. El calendario (`ion-datetime` con `isDateEnabled`) **deshabilita domingos y días cerrados**, que quedan en gris y no se pueden pulsar
* **Pago online con tarjeta** (Stripe Payment Element) con polling automático del estado, e historial de citas con badges de pago
* **Login biométrico** (huella/cara) guardando los tokens en almacenamiento nativo seguro
* **`returnUrl` en el login**, que es lo que permite entrar sin perder lo que se estaba haciendo: lo ponen **los guards al rebotar por falta de sesión** —así una sesión caducada en «Mis citas» devuelve ahí y no a la pantalla de inicio— y también «El equipo», que es público. **Se valida**, porque un destino que llega en un parámetro es un redirect abierto si no se comprueba: solo se aceptan rutas internas —una sola `/` inicial, nunca `//host` ni un esquema ni la barra invertida, que algunos navegadores tratan como la otra—, y se rechazan el propio login (sería un bucle) y la raíz (no es un destino). La validación vive en el core (`rutaInternaSegura`) porque las dos apps la necesitan igual. Lo respetan las **dos** puertas de entrada, el formulario y la huella. Un rebote **por rol** no guarda destino a propósito: ahí no falta una sesión, es que ese sitio no es el suyo, y guardarlo solo serviría para volver a rebotar. Y al entrar se comprueba que el destino sea alcanzable para ese rol: obedecer a ciegas mandaría a la pantalla que el guard del área contraria va a rechazar
* **Foto de perfil desde la cámara o la galería**, con gestión de permisos: si se deniegan cámara y galería la app lo dice en vez de fallar en silencio, y cerrar el selector se trata como cancelación, no como error. En el navegador el plugin cae a un selector de ficheros, así que la misma pantalla funciona sin dispositivo
* **Recibo en PDF** de una cita pagada: el fichero se escribe en el directorio de caché y se abre con la **hoja de compartir del sistema**, que es la que ofrece «Guardar en Archivos», «Abrir con…» o reenviarlo — el WebView no tiene carpeta de descargas ni visor de PDF. En el navegador degrada a una descarga normal, así que la misma pantalla funciona como PWA
* **Asistente conversacional** en una pestaña propia: pregunta por servicios, precios, horario o si queda hueco un día, y el backend responde consultando los datos reales con *tool calling*. Tres decisiones:
    * **Es la única pantalla, aparte del login, a la que se llega sin cuenta.** Su endpoint es público porque se pregunta por precios *antes* de registrarse, y todo `/tabs` exige sesión, así que además de la pestaña hay una ruta `/asistente` **fuera de los guards**, enlazada desde el login. Sin ella ese diseño del backend no lo aprovecharía ningún cliente. El spec de rutas comprueba que no tenga guards y que esté declarada antes del comodín.
    * **La conversación vive solo en memoria.** El backend no guarda estado: en cada turno se le reenvía el historial. Salir de la pantalla la borra, que es lo correcto aquí — no hay nada que valga la pena persistir y no queda en el dispositivo nada de lo que se haya preguntado. El historial se recorta a los **10 turnos más recientes** (no a los primeros: el contexto que hace falta para entender «y el jueves?» es lo último que se dijo), que es lo que acepta el backend y lo que evita que cada mensaje nuevo cueste más tokens que el anterior.
    * **Cada estado de error dice algo distinto**, porque el cliente tiene que poder actuar: con **429** espera, con **503** no vale reintentar y se le ofrece el teléfono, con **404** el asistente no está desplegado en ese backend, y sin conexión se dice tal cual. Si la petición falla, la pregunta **se queda en pantalla** para no obligar a reescribirla.
* **«El equipo»**, con el CV de cada profesional: foto, presentación, especialidades como etiquetas, años de oficio y su Instagram. Se entra desde **la cabecera de Servicios**, al lado de la galería —es escaparate, y dentro de agendar solo lo encontraba quien ya había elegido un servicio y pulsado «Reservar», que es tarde para lo que sirve—, y también **desde el área de trabajo**, para que el personal pueda comprobar desde su propio móvil cómo queda un CV (ahí es solo lectura: la flecha vuelve a `/admin` y no se ofrece pedir cita, porque agendar vive en `/tabs` y su guard los rebotaría). Además, la pantalla es la misma **desde el flujo de agendar** —y se vuelve con la persona ya elegida, arrastrando el servicio que ya estuviera seleccionado, que era eso lo que se pedía— y **desde el login**, con un enlace, para quien todavía no tiene cuenta. Esta segunda entrada es el motivo de que el CV sea público: `GET /api/peluqueros/publicos` se lee **sin token** y no publica nada de la cuenta ni la comisión, y dentro de `/tabs` (que exige sesión) ese diseño solo lo aprovecharía quien ya está registrado, así que la ruta existe **también fuera de los guards**, como la del asistente. Lo único que cambia entre las dos entradas son los botones, y lo decide la sesión y no la ruta: sin cuenta no se puede agendar, así que la acción es entrar, y la flecha de volver no apunta a una ruta con guard. Y **la elección sobrevive al login**: el botón manda a `/auth/login?returnUrl=/tabs/agendar?peluqueroId=…`, con el servicio arrastrado si ya estaba elegido, así que tras entrar se cae directamente en agendar con esa persona puesta. La URL de vuelta se monta con `createUrlTree` y no concatenando, para que el Router codifique los parámetros y no haya dos formas de escribir la misma ruta. Solo aparecen los activos y **en el orden que puso el administrador**, con el nombre como desempate; una ficha sin CV se presenta solo con el nombre, y sin foto se pinta la inicial en vez de un hueco roto
* **Galería de trabajos**, que al abrir una foto **firma el trabajo** («Trabajo de Ana») si esa foto tiene dueño; las de la peluquería no se firman. Se entra desde la cabecera de Servicios y no como sexta pestaña (la barra ya tiene cinco y una más se aprieta). La rejilla se pinta **siempre con la miniatura**, con `loading="lazy"` y altura fija para que no salte al cargar, y la imagen grande se pide solo al abrir una foto: es la única pantalla que carga muchas imágenes de golpe y el límite del plan gratuito de almacenamiento es el tráfico
* Para el personal, el área de trabajo tiene su propia barra de pestañas: **agenda** (con el cierre de citas en un *action sheet*, y las observaciones y el aviso de «no sumará en la producción» en el propio diálogo) y **producción**. Un peluquero no ve las pestañas de gestión de servicios ni de usuarios, y sus rutas lo devuelven a su área en un solo salto. A cambio tiene **«Servicios» de solo consulta**: la misma pantalla que ve un cliente, con fotos, precios, descripciones, duración y buscador, pero sin «Agendar» ni los accesos de la cabecera, que son del área de cliente y su guard lo rebotaría. El administrador no la tiene porque su «Servicios» ya es la gestión
* **Pantalla de contacto** con la dirección, el teléfono y el email del salón. El teléfono y el email son enlaces `tel:` y `mailto:`, que Capacitor saca al marcador y al cliente de correo del sistema en vez de abrirlos dentro del WebView. **La dirección abre la app de mapas predeterminada** del teléfono (Google Maps, Waze u otra, o el selector del sistema si no hay ninguna marcada) y, si no hay ninguna app de mapas, **Google Maps en el navegador**. En la web se abre Google Maps en una pestaña nueva
* Construida con Capacitor: el mismo código se despliega hoy como web y se empaqueta como app Android (`appId com.segovia.peluqueria`), con icono de lanzador y pantalla de arranque propios

### Librería compartida (`packages/core`)

`@peluqueria/core`, consumida por ambas apps:

* `models/`: interfaces TypeScript de cada recurso de la API (`Cita`, `Servicio`, `Usuario`, `Pago`, `Peluquero`, `DiaBloqueado`, `Estadisticas`, `GaleriaFoto`, `Produccion`) y sus enums
* `services/`: un servicio HTTP por recurso (`CitaService`, `PagoService`, `PeluqueroService`, `ProduccionService`, `DiaBloqueadoService`, `EstadisticasService`, `GaleriaService`, ...) más `AuthService` y el token storage
* `guards/`: `authGuard`, `adminGuard` y `staffGuard` (ADMIN o PELUQUERO). La puerta del área de trabajo es `staffGuard` y las pantallas de administración repiten `adminGuard` en su propia ruta: ocultar un enlace no es seguridad, pero enseñar una puerta cerrada es un panel roto. Los tres distinguen **por qué** rebotan: sin sesión van al login con el destino en `returnUrl`, y un peluquero que llega a una pantalla de administración va a `/inicio` —no le falta entrar, le falta el rol, y mandarlo al login le pediría unas credenciales que ya tiene—. Un cliente sí vuelve al login desde `staffGuard`: el panel entero no es para él y aquí no hay pantalla suya a la que ir
* **El login del panel abre a la plantilla, no solo al administrador.** Estuvo exigiendo `isAdmin()` desde antes de que existiera el rol `PELUQUERO`, así que un peluquero recibía «esta cuenta no tiene permisos» y se le cerraba la sesión: la mitad de lo que se le construyó —su agenda, su producción, la galería y su CV— era inalcanzable por la web. Ahora entra quien es `isStaff()` y **se entra por `/inicio`** y no por `/dashboard`, porque el dashboard vive de `/api/estadisticas`, que es de ADMIN: mandar ahí a un peluquero era mandarlo a un 403
* `utils/fecha.ts`: helpers de `YYYY-MM-DD` en hora local (`toISOString()` desplazaría el día en las zonas con offset positivo)
* `utils/imagen.ts`: redimensiona la imagen en el navegador antes de subirla, para que una foto de móvil entre en el límite de 2 MB del backend gastando la CPU del usuario y no la del servidor. Solo **optimiza**: si el entorno no ofrece `createImageBitmap` se sube el original y decide el servidor — la utilidad nunca impide una subida
* `utils/precio.ts`: el formato de los importes, uno solo para las dos apps. Existe porque el formato salía de dos sitios —el pipe `number`, que depende del `LOCALE_ID` que registre cada app, y `toFixed(2)`, que siempre pone punto—, así que el mismo precio se veía «15.00 €» en el panel y «15,00 €» en el móvil. El separador se fija aquí a `es-ES` en vez de dejarlo en manos del locale de cada app: un importe no debería cambiar de forma según por qué pantalla se mire
* `utils/descarga.ts`: convierte un blob en una descarga del navegador. Hace falta porque los ficheros que sirve el API exigen el JWT y no se pueden enlazar directamente; la app móvil lo usa además como respaldo cuando corre en el navegador
* `jwt.interceptor.ts` y `auth.guard.ts`: manejo del JWT y protección de rutas compartidos por las dos apps

## Puesta en marcha

```bash
git clone https://github.com/eduardoandr3s/peluqueria_citas_frontend.git
cd peluqueria_citas_frontend
npm ci                     # instala todos los workspaces (raíz, core, mobile)

# Admin → http://localhost:4200
npx ng serve

# App de clientes → http://localhost:8100
cd mobile
npx ng serve --port 8100
```

Ambas apps esperan el backend en `http://localhost:8080/api` en desarrollo (mira el [README del backend](https://github.com/eduardoandr3s/peluqueria_citas) para arrancarlo, p. ej. con `docker compose up`).

### Configuración

| Archivo | Ajuste | Descripción |
|---------|--------|-------------|
| `src/environments/environment*.ts` | `apiUrl` | URL base del backend (dev: `http://localhost:8080/api`) |
| `mobile/src/environments/environment*.ts` | `apiUrl`, `stripePublishableKey` | URL del backend y clave publicable de Stripe (`pk_test_...`) |
| `firebase.json` | `connect-src` de las dos políticas de contenido | El mismo origen que el `apiUrl` de producción; un test falla si no coinciden |

## Tests

**809 tests con Vitest** se ejecutan en CI en cada push, seguidos de las builds de producción de ambas apps:

| Suite | Tests | Cubre |
|-------|-------|-------|
| Admin + core (`npx ng test`) | 449 | Componentes de features (citas, bloqueos, usuarios, servicios, peluqueros, producción, perfil, dashboard, galería, auth), el date picker de días cerrados, el modal de listado con buscador, el redimensionado de imágenes, la descarga del recibo, el cliente del asistente, y todos los servicios, guards e interceptor del core. Del rol `PELUQUERO` se comprueba lo que **no** hace: no pide la lista de usuarios (ese 403 tumbaría las citas), no ve los botones de caja ni de borrado, y no tiene en el menú los enlaces que su guard rechazaría. De los **permisos configurables** se comprueban las dos caras: apagados no aparecen «Pago manual» ni «Reprogramar», encendidos sí y solo el que se encendió, y un ADMIN los ve con la matriz entera apagada porque no pasa por ella. En la **galería** se cubre el reparto por dueño: un peluquero sin permisos la ve sin ninguna acción, con el de las propias maneja las suyas y no las de un compañero (ni las que no tienen dueño), con el de las ajenas es al revés, y poder editar no da derecho a reordenar. Del **CV público** se cubre el editor compartido por las dos pantallas (una etiqueta con coma se rechaza antes de gastar una petición, la misma con otras mayúsculas no se repite, al llegar otro CV el formulario se rehace —si no, el modal enseñaría el de la ficha anterior— y guardar manda el bloque entero con `null` en lo vaciado, que es lo único que borra), «Mi perfil» (una cuenta sin ficha no ve el bloque, sin el permiso lo ve pero no lo cambia, y la foto del CV no es el avatar de la cuenta) y la ficha del panel (el CV viene anidado en `/gestion`, se guarda con su propio botón y no con la ficha, y el orden en «Equipo» va en la ficha porque desplaza a los compañeros). De los **módulos** se comprueba lo que un permiso no puede hacer: sin ningún medio de cobro no aparece «Pago manual» **ni para un ADMIN**, el modal solo ofrece los medios encendidos y trae marcado uno que existe, sin comisiones la columna desaparece de producción y de la ficha y guardar no manda el porcentaje ni toca las excepciones, sin pagos no se avisa de que una cita no sumará (ahí suma igual), y en la pantalla de módulos: se manda solo lo que cambia, se avisa de lo que se pierde antes de guardar, y un padre sin hijos encendidos —o un hijo bajo un padre apagado— se marca como que no aplica. Y del servicio del core: antes de la primera respuesta da todo por encendido (esconderlo todo dejaría un panel inútil por un fallo de red), que una entrada de menú gobernada por un módulo **desaparece también para un ADMIN** (producción y galería), que sin el módulo del equipo no hay pestaña de CV en la ficha ni bloque en «Mi perfil» —y ahí ni siquiera se pide, porque el endpoint responde 409—, y **un backend dormido no deja la app sin arrancar** —se espera como mucho dos segundos y la petición sigue viva para corregirse sola—, y que **al volver a primer plano se vuelve a preguntar**, que es lo que hace que apagar un módulo llegue al móvil sin matar la app |
| Mobile (`cd mobile && npx ng test`) | 360 | Flujo de reserva (incl. selector de peluquero y días cerrados deshabilitados), página de pago Stripe, login biométrico y token storage, cámara y foto de perfil, recibo en PDF (compartir en el dispositivo, descarga en el navegador), historial de citas, pantalla de contacto, el chat del asistente (traducción de errores por estado, recorte del historial), la galería de trabajos y su firma de autoría, el cierre de citas con sus avisos según haya pago o no, la producción propia y la comparativa, los permisos configurables en el menú de acciones de una cita, el cobro en efectivo o por transferencia desde el móvil (que sigue disponible con la cita ya cerrada, porque el orden natural es cerrar y cobrar después), y las rutas y guards de las pestañas. De la pantalla **«El equipo»**: sale de la ruta pública y no del listado que pide token, respeta el orden que puso el ADMIN sin reordenar por su cuenta, los años se escriben en singular o plural y con cero no se pintan, el enlace de Instagram se monta desde el usuario guardado, la ida y vuelta desde agendar no pierde el servicio que ya estaba elegido, y **con y sin cuenta**: sin sesión el botón lleva al login **con el destino en `returnUrl`** (con el servicio arrastrado si ya venía elegido), la flecha de volver no apunta a una ruta con guard, y el listado se carga igual porque el endpoint no pide token. Del **`returnUrl`** se cubren las dos caras: un cliente cae donde venía en la URL y por las dos puertas (formulario y huella), y **no se obedece** un destino de fuera de la app, sin barra inicial, protocolo-relativo, con esquema, con barra invertida o que vuelva al propio login. De los **guards**, que los cuatro que exigen sesión guardan el destino con sus parámetros, que la raíz no se guarda porque no es un destino, y que un rebote por **rol** no guarda nada. Y del reparto por área: a un cliente no se le manda al área de trabajo ni al personal a la de cliente, pero lo que no es de ningún área (`/pago/:id`, `/equipo`, `/asistente`) vale para los dos. De las rutas se comprueba que la pública existe fuera de `/tabs`, sin guards y antes del comodín; y del **login**, sobre la plantilla, que siguen ahí sus dos salidas sin cuenta (el equipo y el asistente), porque el enlace **es** el mecanismo: borrarlo no rompería ni el compilador ni ningún otro test, y esas rutas se quedarían inalcanzables. Del **asistente**, que la pantalla tiene salida: sin cuenta la flecha lleva al login, con sesión a su área (`/tabs` o `/admin`, la que no le rebote el guard) y dentro de las pestañas no se pinta, porque ahí la salida ya es la barra de abajo; también sobre la plantilla, y por el mismo motivo. De los **módulos**: sin ningún medio de cobro no hay «Cobrar» ni para un ADMIN, los radios son solo los medios encendidos con el primero marcado, cerrar una cita sin pagos no avisa de que no sumará, la comisión `null` no imprime «NaN €» ni rompe el total de la comparativa, y la ruta de pago está cerrada por un guard porque la URL se puede escribir a mano. De los módulos de la fase 7 se cubre lo que **es el único camino** a cada pantalla: los dos iconos de la cabecera de Servicios se comprueban **sobre la plantilla** (borrarlos dejaría la galería y el equipo inalcanzables), el enlace del login al equipo se cae solo él y el del asistente se queda, la pestaña de producción desaparece del móvil, y `/equipo` sigue sin exigir sesión aunque ahora lleve el guard de su módulo. Y de **«El equipo»** ahora también el personal: vuelve a `/admin` y no a agendar (esa ruta la rebota su guard) y no se le ofrece pedir cita, porque para ellos la pantalla es un escaparate. Y del **catálogo del personal**: la pestaña se comprueba sobre la plantilla porque es su único camino (va entre «Mi producción» y «Perfil», sigue ahí sin el módulo de producción y la barra del ADMIN no cambia), la ruta carga la misma pantalla que ve el cliente y no una copia, la gestión sigue cerrada por `adminGuard`, y en esa pantalla el personal ve los mismos datos sin «Agendar» ni los iconos de la cabecera, mientras que el cliente no pierde nada. Y de la **dirección de Contacto**: en la app se entrega al sistema como ubicación para que la abra la app de mapas predeterminada, y si no hay ninguna o el plugin falla acaba en Google Maps en el navegador, porque tocarla no puede quedarse sin hacer nada; en la web se abre Google Maps en una pestaña nueva **sin ningún `await` antes**, porque fuera del gesto del usuario el bloqueador de ventanas se la comería; lo que se busca es la dirección que se ve, sin una coma suelta si falta la calle o la localidad; y la fila pulsable se comprueba sobre la plantilla, porque el `(click)` es el mecanismo |

```bash
npx ng test --watch=false            # admin + core
cd mobile && npx ng test --watch=false   # mobile
```

> Una regla para la suite del móvil: **dos ficheros de spec nunca deben hacer `vi.mock` del mismo módulo.** El builder `@angular/build:unit-test` empaqueta los specs, así que el registro de mocks es compartido: cuando dos ficheros registran un factory para el mismo módulo sobrevive uno solo y el otro acaba usando los dobles del primero sin avisar. No se reproduce en local, solo en el runner de 2 cores de CI, así que verde en local no dice nada al respecto. Los specs que necesitan el mismo doble van en el mismo fichero.

## Build y despliegue

Ambas apps se despliegan en **Firebase Hosting** como sites separados del mismo proyecto (`firebase.json` multi-site: target `admin` → `dist/peluqueria-frontend/browser`, target `app` → `mobile/www`):

```bash
# Admin
npx ng build

# App de clientes (versión web)
cd mobile && npx ng build --configuration production && cd ..

# Desplegar los dos sites
firebase deploy --only hosting
```

### Política de contenido (CSP)

Las dos webs envían una `Content-Security-Policy-Report-Only`, cada una la suya, desde `firebase.json`. Está **en modo de solo aviso**: no bloquea nada, y lo que bloquearía sale en la consola del navegador. No se recoge en ningún sitio, así que hay que mirarla con la consola abierta y en un perfil sin extensiones, que provocan avisos propios.

* **Solo afecta a la web.** La APK sirve los ficheros desde el teléfono y no recibe la cabecera.
* **El panel no admite a Stripe** y la app sí, porque el pago solo está en la app.
* **`inlineCritical` está desactivado** en los dos `angular.json`: con él, Angular carga el CSS desde un `onload` en la página, y una política que bloquee dejaría la web sin estilos.
* **Para que bloquee** basta con cambiar el nombre de la cabecera a `Content-Security-Policy`, después de haber recorrido las dos webs sin avisos, pago con 3D Secure incluido.

Para verla en local con las builds hechas: `firebase serve --only hosting`.

Para empaquetar la app de clientes para Android (Play Store):

```bash
cd mobile
npx ng build --configuration production
npx cap add android     # solo la primera vez
npx cap sync android
npx cap open android    # abre Android Studio para generar el AAB
```

El icono de lanzador y la pantalla de arranque se generan desde el logo de la peluquería con `npm run assets` (dentro de `mobile/`). **Leer antes `mobile/assets/LEEME.md`**: la herramienta pisa en cada ejecución unas cuantas decisiones hechas a mano, y el splash es un único drawable XML en vez de los 26 bitmaps que ella produce — dejar los dos es un recurso duplicado y la build falla.

## Backend

La API REST (Java 21 + Spring Boot 4) vive en [peluqueria_citas](https://github.com/eduardoandr3s/peluqueria_citas): autenticación JWT con refresh tokens, citas con disponibilidad por peluquero, pagos Stripe con webhooks firmados, almacenamiento de imágenes en Supabase Storage validadas por magic bytes, estadísticas, recordatorios por correo, galería de trabajos, rol `PELUQUERO` con producción y comisiones, y una suite de 542 tests (unitarios + Testcontainers).

---
*Desarrollado por Eduardo Andrés Segovia Román.*
