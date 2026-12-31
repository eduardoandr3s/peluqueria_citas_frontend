# Design

## Context

Las dos webs son estáticas y las sirve Firebase Hosting, que devuelve el mismo `index.html` para
todas las rutas. No hay un servidor que pueda poner un nonce distinto en cada respuesta.

Lo que cargan, visto en el código y en las respuestas de la API:

| Qué | Origen | Panel | App |
|---|---|---|---|
| Scripts, CSS e imágenes propias | la propia web | sí | sí |
| Datos | la API | sí | sí |
| Fotos (catálogo, galería, equipo, avatares) | Supabase Storage | sí | sí |
| Pago | Stripe | no | sí |
| Foto elegida, que se lee con `fetch` | `blob:` | no | sí |

Angular y Ionic insertan los estilos de cada componente con etiquetas `<style>`. Además, la
optimización `inlineCritical` de Angular mete parte del CSS en la página y carga el resto con un
`onload="this.media='all'"`, que es un script en línea.

La APK sirve estos mismos ficheros desde el propio teléfono y no pasa por el hosting.

## Goals / Non-Goals

**Goals:**
- Una política que se pueda activar cambiando solo el nombre de la cabecera.
- Que un origen que cambie no se quede desfasado en silencio.

**Non-Goals:**
- Bloquear nada todavía.
- Recoger los avisos de los usuarios. Solo se ven en la consola de cada navegador.
- Proteger la APK.
- Otras cabeceras de seguridad.

## Decisions

### 1. Una cabecera del hosting y no una etiqueta `<meta>`

`Content-Security-Policy-Report-Only` va en `firebase.json`, una por web y para todas las rutas.

- *Descartado: `<meta http-equiv>`, incluida la opción `autoCsp` de Angular.* Una etiqueta no admite
  el modo de solo aviso: bloquearía desde el primer día, y también dentro de la APK.

### 2. Sin CSS crítico en línea (`inlineCritical: false`)

Se desactiva en las dos apps. El CSS completo pesa unos 7 y 8 kB comprimido, así que esperarlo no se
nota, y la página se queda sin scripts en línea.

- *Descartado: admitir ese `onload` con `'unsafe-hashes'` y su hash.* Ataría la política a un texto
  que genera Angular y que puede cambiar al actualizarlo.
- *Descartado: `'unsafe-inline'` en los scripts.* Anula casi toda la protección.

### 3. `'unsafe-inline'` en los estilos

Es necesario por los estilos de los componentes: sin nonce no hay otra forma. Un estilo ajeno puede
desfigurar la página, pero no leer la sesión.

### 4. `https://*.supabase.co` para las fotos

El proyecto concreto de Supabase es configuración de la API, y el frontend no lo conoce. Escribirlo
aquí dejaría sin fotos a una peluquería nueva por un dato que nadie sabría que hay que cambiar.

### 5. La URL de la API, vigilada por un test

La política la repite, porque `firebase.json` no puede leer el fichero de entorno. Un test por app
comprueba que coinciden, que los scripts no admiten `'unsafe-inline'` ni `'unsafe-eval'` y que
`inlineCritical` sigue desactivado.

### 6. De Stripe, solo lo que pide su documentación para Stripe.js

`js.stripe.com` y sus subdominios en scripts y marcos, `hooks.stripe.com` en marcos (3D Secure) y
`api.stripe.com` en conexiones. Se deja fuera Google Maps, que solo hace falta para el formulario de
direcciones, que no se usa.

## Risks / Trade-offs

- [Los avisos no llegan a ningún sitio] → Un fallo que solo vea un cliente no se conocería. Antes de
  bloquear hay que recorrer las dos webs con la consola abierta, pago con 3D Secure incluido, o
  añadir un sitio donde recogerlos.
- [Stripe puede activar métodos de pago con otros orígenes, como Link] → En este modo solo avisa. Al
  activar la política hay que revisar qué métodos tiene la cuenta.
- [Las extensiones del navegador también provocan avisos] → No son de la web; se comprueba en un
  perfil limpio.

## Migration Plan

Se despliega con las dos webs y se comprueba que la cabecera llega y que el uso normal no da avisos.
Para deshacerlo basta quitar las cabeceras de `firebase.json` y volver a desplegar. Para bloquear, en
otro cambio, la cabecera pasa a llamarse `Content-Security-Policy`.
