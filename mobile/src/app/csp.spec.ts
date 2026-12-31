import angular from '../../angular.json';
import firebase from '../../../firebase.json';
import { environment } from '../environments/environment.prod';

/**
 * La política vive en `firebase.json`, que ningún compilador comprueba. Estos tests vigilan lo que
 * se rompería sin avisar el día que pase de solo avisar a bloquear.
 */
const directivas = new Map<string, string[]>();
const cabeceras: { key: string; value: string }[] =
  (firebase.hosting.find((h) => h.target === 'app') as any)?.headers?.[0]?.headers ?? [];
for (const directiva of (cabeceras.find((c) => c.key.startsWith('Content-Security-Policy'))?.value ?? '').split(';')) {
  const [nombre, ...origenes] = directiva.trim().split(/\s+/);
  directivas.set(nombre, origenes);
}

describe('Política de contenido de la web de la app', () => {
  it('admite la API a la que apunta la app', () => {
    // La URL está repetida: `firebase.json` no puede leer el fichero de entorno.
    expect(directivas.get('connect-src')).toContain(new URL(environment.apiUrl).origin);
  });

  it('no admite scripts en línea ni eval, que anularían la protección', () => {
    const scripts = directivas.get('script-src');
    expect(scripts).toContain("'self'");
    expect(scripts).not.toContain("'unsafe-inline'");
    expect(scripts).not.toContain("'unsafe-eval'");
  });

  it('el CSS no depende de un script en línea', () => {
    // Con `inlineCritical`, Angular carga la hoja de estilos desde un `onload` en la página. Al
    // bloquear, ese `onload` no se ejecutaría y la web se quedaría sin estilos.
    const produccion = angular.projects['app'].architect.build.configurations.production as any;
    expect(produccion.optimization?.styles?.inlineCritical).toBe(false);
  });

  it('admite lo que Stripe pide para el formulario de pago y para 3D Secure', () => {
    expect(directivas.get('script-src')).toContain('https://js.stripe.com');
    expect(directivas.get('connect-src')).toContain('https://api.stripe.com');
    expect(directivas.get('frame-src')).toEqual(
      expect.arrayContaining(['https://js.stripe.com', 'https://hooks.stripe.com']),
    );
  });
});
