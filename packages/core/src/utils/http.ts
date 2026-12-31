import { HttpErrorResponse } from '@angular/common/http';

/**
 * Si el fallo es de no haber podido hablar con el servidor: sin red (estado 0), o un 5xx suyo o
 * del proxy que tiene delante, que es lo que se ve mientras se reinicia.
 *
 * Importa distinguirlo porque **no dice nada de la petición**: ni que la sesión haya caducado ni
 * que los datos estén mal. Tomarlo por un rechazo echaría a quien pierde la cobertura un momento.
 */
export function esFalloDeConexion(err: unknown): boolean {
  return err instanceof HttpErrorResponse && (err.status === 0 || err.status >= 500);
}
