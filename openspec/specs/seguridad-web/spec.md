# seguridad-web Specification

## Purpose
Las protecciones que el panel y la web de la app piden al navegador para que un contenido ajeno no
pueda actuar dentro de sus páginas ni llevarse la sesión.

## Requirements

### Requirement: Las dos webs envían una política de contenido en modo de solo aviso
El panel y la web de la app SHALL enviar una política de seguridad de contenido en modo de solo aviso
en todas sus rutas. Lo que la política no admite SHALL quedar anotado en la consola del navegador y
MUST NOT bloquearse. Es siempre activa: no depende de ningún módulo.

#### Scenario: Se abre cualquier ruta
- **WHEN** se abre cualquier ruta del panel o de la web de la app
- **THEN** la respuesta lleva la política en modo de solo aviso y ninguna que bloquee

#### Scenario: Aparece algo que la política no admite
- **WHEN** la página ejecuta un script en línea o carga un script de un origen que no está en la política
- **THEN** el navegador lo anota en su consola y la página sigue funcionando igual

### Requirement: El uso normal no produce avisos
La política SHALL admitir todo lo que las webs usan: sus propios ficheros, la API, las fotos del
almacén y, en la web de la app, el pago con Stripe y la foto de perfil elegida por el usuario. La del
panel MUST NOT admitir a Stripe, que no usa.

#### Scenario: Pantallas con fotos
- **WHEN** se abre el catálogo, la galería o el equipo con fotos
- **THEN** las fotos se ven y no hay avisos

#### Scenario: Pago con tarjeta
- **WHEN** un cliente abre el pago de una cita en la web de la app
- **THEN** el formulario de Stripe se carga y no hay avisos

#### Scenario: Foto de perfil
- **WHEN** alguien elige una foto de perfil en la web de la app
- **THEN** la foto se lee y se sube sin avisos

### Requirement: Las páginas no llevan scripts en línea
Las páginas publicadas MUST NOT contener scripts ni manejadores de eventos en línea, para que la
política pueda bloquear los ajenos sin excepciones. Los estilos SHALL cargarse sin depender de ellos.

#### Scenario: Página publicada
- **WHEN** se pide la página de cualquiera de las dos webs
- **THEN** no contiene ningún script en línea y sus estilos se aplican
