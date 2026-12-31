import angular from '../../angular.json';
import firebase from '../../firebase.json';
// Como texto y no como módulo: al ejecutar los tests, Angular sustituye este fichero por el de
// desarrollo, y la política tiene que cuadrar con el de producción.
// @ts-expect-error TypeScript no conoce los imports de texto del empaquetador.
import entorno from '../environments/environment.ts' with { loader: 'text' };

/**
 * La política vive en `firebase.json`, que ningún compilador comprueba. Estos tests vigilan lo que
 * se rompería sin avisar el día que pase de solo avisar a bloquear.
 */
const directivas = new Map<string, string[]>();
const cabeceras: { key: string; value: string }[] =
  (firebase.hosting.find((h) => h.target === 'admin') as any)?.headers?.[0]?.headers ?? [];
for (const directiva of (cabeceras.find((c) => c.key.startsWith('Content-Security-Policy'))?.value ?? '').split(';')) {
  const [nombre, ...origenes] = directiva.trim().split(/\s+/);
  directivas.set(nombre, origenes);
}

describe('Política de contenido del panel', () => {
  it('admite la API a la que apunta la app', () => {
    // La URL está repetida: `firebase.json` no puede leer el fichero de entorno.
    const apiUrl = /apiUrl: '([^']+)'/.exec(entorno)?.[1] ?? '';
    expect(directivas.get('connect-src')).toContain(new URL(apiUrl).origin);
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
    const produccion = angular.projects['peluqueria-frontend'].architect.build.configurations.production as any;
    expect(produccion.optimization?.styles?.inlineCritical).toBe(false);
  });

  it('no admite a Stripe, que solo se usa en la app', () => {
    expect([...directivas.values()].flat().some((origen) => origen.includes('stripe'))).toBe(false);
  });
});
