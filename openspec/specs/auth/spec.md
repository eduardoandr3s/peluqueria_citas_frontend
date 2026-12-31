# auth Specification

## Purpose
Cómo se entra en el panel y en la app móvil, qué se le cuenta a quien no lo consigue, cuándo se
cierra una sesión y qué se pide a una contraseña nueva.

## Requirements

### Requirement: Un fallo de conexión no cierra la sesión
Cuando una sesión caducada no se puede renovar porque no hay red o el servidor no está disponible,
las dos apps SHALL conservarla y dejar al usuario en la pantalla donde estaba, con el aviso de que
su acción ha fallado. Al recuperar la conexión, la siguiente acción SHALL renovar la sesión sin
pasar por el login. La sesión SHALL cerrarse solo cuando el servidor la rechaza. Es siempre activa:
no depende de ningún módulo.

#### Scenario: Se corta la red al renovar
- **WHEN** la sesión ha caducado, el usuario hace una acción y la red falla al renovarla
- **THEN** la acción falla, el usuario sigue en su pantalla y la sesión se conserva

#### Scenario: El servidor está caído al renovar
- **WHEN** la sesión ha caducado y el servidor responde con un error 5xx al renovarla
- **THEN** la acción falla, el usuario sigue en su pantalla y la sesión se conserva

#### Scenario: Vuelve la conexión
- **WHEN** tras uno de esos fallos vuelve la conexión y el usuario repite la acción
- **THEN** la sesión se renueva y la acción se completa sin pedirle la contraseña

#### Scenario: El servidor rechaza la sesión
- **WHEN** la sesión ha caducado y el servidor rechaza la renovación
- **THEN** la sesión se cierra y el usuario va al login

### Requirement: El login móvil dice por qué no se ha podido entrar
El login de la app móvil SHALL enseñar el motivo que da el servidor cuando rechaza la entrada. MUST
NOT hablar de un error de conexión si el servidor ha respondido que las credenciales no valen o que
la cuenta está desactivada.

#### Scenario: Contraseña incorrecta
- **WHEN** alguien entra con una contraseña que no es la suya
- **THEN** ve que las credenciales son incorrectas

#### Scenario: Cuenta desactivada
- **WHEN** alguien entra en una cuenta desactivada con su contraseña
- **THEN** ve que la cuenta está desactivada

#### Scenario: Sin conexión
- **WHEN** alguien intenta entrar sin red o con el servidor caído
- **THEN** ve un error de conexión

### Requirement: Los formularios piden al menos 8 caracteres para una contraseña nueva
Los formularios de registro, de restablecer la contraseña y de usuarios SHALL pedir al menos 8
caracteres y decirlo en la pantalla. Con menos, MUST NOT enviar nada al servidor. Al editar un
usuario, dejar la contraseña vacía SHALL seguir significando que no se cambia. El login MUST NOT
exigir una longitud mínima.

#### Scenario: Contraseña nueva de 7 caracteres
- **WHEN** alguien se registra, restablece su contraseña o crea un usuario con una de 7 caracteres
- **THEN** el formulario no se envía

#### Scenario: Editar un usuario con 7 caracteres
- **WHEN** se edita un usuario y se escribe una contraseña nueva de 7 caracteres
- **THEN** el formulario no se envía

#### Scenario: Editar un usuario sin tocar la contraseña
- **WHEN** se edita un usuario y se deja la contraseña vacía
- **THEN** los demás datos se guardan y la contraseña no cambia

#### Scenario: Entrar con una contraseña corta anterior
- **WHEN** alguien cuya contraseña tiene menos de 8 caracteres entra con ella
- **THEN** el login la envía con normalidad
