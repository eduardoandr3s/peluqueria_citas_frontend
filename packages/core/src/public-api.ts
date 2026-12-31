/**
 * API pública de `@peluqueria/core`: modelos, servicios HTTP, guards e
 * interceptor compartidos entre el panel admin y la app móvil.
 *
 * El core no depende de ninguna UI (ni Ionic ni Tailwind) ni de un archivo de
 * entorno concreto: la URL del API se inyecta vía el token `API_URL`.
 */
export * from './api.config';

// Modelos
export * from './models/auth.model';
export * from './models/cita.model';
export * from './models/servicio.model';
export * from './models/usuario.model';
export * from './models/pago.model';
export * from './models/estadisticas.model';
export * from './models/peluquero.model';
export * from './models/dia-bloqueado.model';
export * from './models/asistente.model';
export * from './models/galeria.model';
export * from './models/produccion.model';
export * from './models/permiso.model';
export * from './models/modulo.model';
export * from './models/negocio.model';

// Servicios HTTP
export * from './services/auth.service';
export * from './services/token-storage';
export * from './services/cita.service';
export * from './services/servicio.service';
export * from './services/usuario.service';
export * from './services/pago.service';
export * from './services/estadisticas.service';
export * from './services/peluquero.service';
export * from './services/dia-bloqueado.service';
export * from './services/asistente.service';
export * from './services/galeria.service';
export * from './services/produccion.service';
export * from './services/permiso.service';
export * from './services/modulo.service';
export * from './services/negocio.service';

// Utilidades
export * from './utils/fecha';
export * from './utils/http';
export * from './utils/imagen';
export * from './utils/precio';
export * from './utils/descarga';
export * from './utils/ruta';
export * from './utils/primer-plano';

// Guards e interceptor
export * from './guards/auth.guard';
export * from './guards/modulo.guard';
export * from './interceptors/jwt.interceptor';
