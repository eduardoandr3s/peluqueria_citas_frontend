# Design

## Context

El interceptor de `packages/core` renueva la sesión ante un 401 y reintenta la petición. Si la
renovación falla, cierra la sesión sin mirar por qué, salvo que la sesión haya cambiado entretanto
(`SesionSustituidaError`).

El desbloqueo con huella (`BiometricService.unlock`) ya hace esa distinción: un estado 0 o 5xx es
«error-conexion» y conserva el enrolamiento; lo demás cierra la sesión. El mismo fallo se trata, por
tanto, de dos maneras según por dónde llegue.

El login móvil solo reconoce el 401. La API responde hoy 400 a unas credenciales incorrectas, y a una
cuenta desactivada también; el 401 llegará con el cambio de la API. El cuerpo es el mismo en todos
los casos, `{ "error": "..." }`.

## Goals / Non-Goals

**Goals:**
- Una sola idea de qué es un fallo de conexión, compartida por el interceptor, la huella y el login.
- Que el frontend funcione igual con la API anterior y con la nueva.

**Non-Goals:**
- Reintentar solo al volver la red. La acción falla y la repite el usuario.
- Cambiar el mensaje del login del panel, que ya enseña el motivo del servidor.
- El caso en que el servidor renueva la sesión pero la respuesta se pierde por el camino. La app se
  queda con un token ya gastado, el servidor lo toma por robado y cierra la sesión. Eso solo se puede
  resolver en la API.

## Decisions

### 1. `esFalloDeConexion(err)` en `packages/core/src/utils/http.ts`

Devuelve verdadero para un `HttpErrorResponse` con estado 0 (sin red) o 5xx (el servidor o su proxy
no pueden atender). Es la condición que ya usaba la huella, movida al core.

- *Descartado: cerrar la sesión solo con un 401 y conservarla con todo lo demás.* Un 400 al renovar
  significa que el token guardado no vale; conservarlo dejaría una sesión que falla siempre y de la
  que solo se sale cerrando a mano.
- *Descartado: mirar `navigator.onLine`.* Dice si hay interfaz de red, no si se llega al servidor.

### 2. El interceptor propaga el error de la renovación, no el 401 original

Quien reciba el error ve un fallo de conexión, que es lo que ha pasado. Con el 401 original, una
pantalla podría decir que la sesión ha caducado.

### 3. El login móvil se fía del texto del servidor

Si no es un fallo de conexión, enseña `error.error` y, si no viniera, un texto propio. No mira el
código, así que vale con el 400 de hoy y con el 401 que llegará. Es lo que ya hace el panel.

- *Descartado: añadir el 400 a la condición del 401.* Diría «contraseña incorrecta» a quien tiene la
  cuenta desactivada.

### 4. La longitud mínima, en una constante del core

`PASSWORD_MIN`, junto a los modelos de autenticación. La usan los validadores y los textos de los
cinco formularios, para que no se pueda cambiar uno y olvidar otro.

## Risks / Trade-offs

- [Sin red, la sesión se conserva en el dispositivo] → Ya estaba guardada antes del fallo, y sin
  hablar con el servidor no da acceso a nada.
- [Las APK instaladas siguen pidiendo 6 caracteres] → Con 6 o 7, el registro dirá «Revisa los datos
  introducidos» cuando la API exija 8. Se resuelve con la APK nueva.

## Migration Plan

Se publica **antes** que el cambio de la API: con los formularios pidiendo 8 y la API aceptando 6 no
falla nada. Al revés, restablecer con 6 o 7 caracteres diría que el enlace no es válido. Para
deshacerlo basta volver a desplegar la versión anterior.
