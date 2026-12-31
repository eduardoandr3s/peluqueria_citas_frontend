# Proposal

## Why

Dos fallos hacen que la app culpe a quien no es. En el login móvil, equivocarse de contraseña dice
«Error de conexión». Y si la red se corta justo cuando toca renovar la sesión, las dos apps la
cierran y mandan al login, como si hubiera caducado: en un móvil, que pierde la cobertura en
cualquier ascensor, es fácil que pase.

Además, la API va a exigir 8 caracteres a las contraseñas nuevas y los formularios siguen diciendo
que bastan 6.

## What Changes

- El login móvil enseña el motivo que da el servidor: credenciales incorrectas o cuenta
  desactivada. «Error de conexión» queda solo para cuando no se ha podido hablar con él.
- Un corte de red o una caída del servidor al renovar la sesión ya no la cierra. La acción falla con
  su aviso y, al volver la conexión, la sesión se renueva sin pasar por el login.
- La sesión se sigue cerrando cuando el servidor la rechaza.
- Los formularios que fijan una contraseña piden al menos 8 caracteres: registro, restablecer y
  usuarios, en las dos apps. En los usuarios de la app móvil se comprueba también al editar, que
  hasta ahora no se miraba.
- El login no pide una longitud mínima: quien tenga una contraseña más corta sigue entrando.

**Módulos**: es **siempre activa**. La autenticación no va detrás de ningún módulo.

## Capabilities

### New Capabilities
- `auth`: cómo se entra en las dos apps, cuándo se cierra una sesión y qué se pide a una contraseña
  nueva.

### Modified Capabilities
(ninguna: es la primera especificación de este repositorio)

## Impact

- **`packages/core`**: el interceptor, una utilidad nueva para reconocer un fallo de conexión y la
  longitud mínima de contraseña.
- **App móvil**: login, registro, restablecer, usuarios y el desbloqueo con huella, que pasa a usar
  la misma utilidad sin cambiar lo que hace.
- **Panel**: restablecer y usuarios.
- **Dependencias**: ninguna nueva.
- **Documentación**: los contadores de tests de los dos README.
- **Despliegue**: el panel y la web de la app, con el despliegue manual. En los teléfonos llega con
  una APK nueva.
- **OpenSpec**: es el primer cambio de este repositorio que lo usa, así que añade también
  `openspec/config.yaml`.
