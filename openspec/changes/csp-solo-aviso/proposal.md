# Proposal

## Why

Las dos webs guardan la sesión en el navegador, así que un script ajeno que se colara en la página
podría llevársela. Una política de seguridad de contenido (CSP) limita de dónde se cargan scripts,
imágenes y conexiones, y hoy no hay ninguna. Activarla de golpe es arriesgado: si falta un origen,
deja de funcionar el pago o desaparecen las fotos.

## What Changes

- El panel y la web de la app envían una CSP en **modo de solo aviso**: el navegador anota en su
  consola lo que la política bloquearía, pero no bloquea nada.
- Cada web tiene la suya. La del panel solo admite la propia web, la API y las fotos; la de la app
  añade Stripe, que solo se usa ahí.
- El CSS pasa a cargarse con un enlace normal. Hasta ahora la página llevaba un pequeño script en
  línea para cargarlo en diferido; una política activa lo bloquearía y dejaría la web sin estilos.

Bloquear de verdad queda para otro cambio, cuando se haya usado un tiempo sin avisos.

**Módulos**: es **siempre activa**. No va detrás de ningún módulo.

## Capabilities

### New Capabilities
- `seguridad-web`: las protecciones que las webs piden al navegador. En este cambio, la política de
  contenido en modo de solo aviso.

### Modified Capabilities
(ninguna: `auth` no se toca)

## Impact

- **Llega a**: el panel y la web de la app, con el despliegue manual. **No** a la APK, que no se sirve
  desde el hosting; no hace falta una nueva.
- **Configuración**: `firebase.json` (las cabeceras) y los dos `angular.json` (la carga del CSS).
- **API**: ninguno. Quien cambie la URL de la API tiene que cambiarla también en la política; un test
  avisa si no coinciden.
- **Documentación**: los README explican la política y suman los tests nuevos.
