# Tasks

## 1. Tests en rojo

- [x] 1.1 Crear `src/app/csp.spec.ts` y `mobile/src/app/csp.spec.ts`: la política admite el origen de `apiUrl`, los scripts no llevan `'unsafe-inline'` ni `'unsafe-eval'` y `inlineCritical` está desactivado. En el del panel, además, que no aparece Stripe. Se verifica con los tests en rojo, porque aún no hay política.

## 2. Configuración

- [x] 2.1 Desactivar `inlineCritical` en la configuración de producción de `angular.json` y `mobile/angular.json`. Se verifica con las dos builds y con sus `index.html` sin `onload` ni `<script>` sin `src`.
- [x] 2.2 Añadir en `firebase.json` la cabecera de cada web. Se verifica con 1.1 en verde.

## 3. Comprobación en un navegador

- [x] 3.1 Servir las dos builds con el hosting local de Firebase, que aplica `firebase.json`, y recorrer sus pantallas con un perfil limpio, recogiendo los avisos. Se verifica con la cabecera presente, los estilos aplicados, las fotos cargadas y cero avisos.
- [x] 3.2 Cargar en la web de la app el formulario de pago de Stripe y leer una imagen `blob:`. Se verifica con cero avisos.
- [x] 3.3 Provocar un script en línea y uno de otro origen. Se verifica con sus avisos registrados, que es lo que demuestra que 3.1 y 3.2 los habrían visto, y con la página funcionando.

## 4. Documentación y conjunto

- [x] 4.1 Ejecutar las dos suites. Se verifica con 0 fallos.
- [x] 4.2 Explicar en `README.md` y `README.es.md` la política, cómo ver los avisos y que la URL de la API está también en `firebase.json`, y actualizar los contadores. Se verifica con las cifras de 4.1 y un `grep` de las anteriores que no devuelve nada.

## 5. Entrega

- [x] 5.1 Abrir la PR indicando qué mirar tras desplegar. Se verifica con la PR abierta y su CI en verde.
