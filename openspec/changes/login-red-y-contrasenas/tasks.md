# Tasks

## 1. Sesión y red

- [x] 1.1 En `jwt.interceptor.spec.ts`, añadir el caso de la renovación que falla por red y por un 5xx: la sesión se conserva, no se navega, llega el error de conexión y la siguiente petición renueva y se completa. Se verifica con el test en rojo sobre el código anterior.
- [x] 1.2 Crear `packages/core/src/utils/http.ts` con `esFalloDeConexion`, exportarla y usarla en el interceptor, actualizando su comentario. Se verifica con 1.1 en verde y con el test del rechazo del servidor, que sigue cerrando la sesión.
- [x] 1.3 Usar la misma utilidad en `BiometricService.unlock`. Se verifica con sus tests en verde, sin tocarlos.

## 2. Login móvil

- [x] 2.1 En `login.page.spec.ts`, cubrir credenciales incorrectas con 400 y con 401, cuenta desactivada y fallo de conexión con estado 0 y 500. Se verifica con los casos de 400 en rojo sobre el código anterior.
- [x] 2.2 En `login.page.ts`, enseñar el motivo del servidor salvo que el fallo sea de conexión. Se verifica con 2.1 en verde.

## 3. Longitud de la contraseña

- [x] 3.1 En los specs de los cinco formularios, comprobar que 7 caracteres no se envían y pasar los casos válidos a 8. En los de usuarios, también al editar. Se verifica con los casos de 7 en rojo sobre el código anterior.
- [x] 3.2 Añadir `PASSWORD_MIN` al core y usarla en los validadores y los textos de restablecer y usuarios del panel, y de registro, restablecer y usuarios de la app móvil. Se verifica con 3.1 en verde y con un `grep` del 6 en esos formularios que no devuelve nada.

## 4. Documentación y conjunto

- [x] 4.1 Ejecutar las dos suites y las dos builds de producción. Se verifica con 0 fallos.
- [x] 4.2 Actualizar los contadores en `README.md` y `README.es.md`. Se verifica con las cifras iguales a las de 4.1 y un `grep` de las anteriores que no devuelve nada.

## 5. Entrega

- [x] 5.1 Abrir la PR indicando el orden de publicación (este cambio antes que el de la API). Se verifica con la PR abierta y su CI en verde.
