import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { API_URL } from '../api.config';
import { AuthResponse } from '../models/auth.model';
import { AuthService } from '../services/auth.service';
import { jwtInterceptor } from './jwt.interceptor';

const API = 'http://test/api';

const authResponse = (over: Partial<AuthResponse> = {}): AuthResponse => ({
  token: 'jwt-nuevo',
  refreshToken: 'r2',
  email: 'a@b.com',
  nombre: 'Ana',
  rol: 'USER',
  ...over,
});

describe('jwtInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let auth: AuthService;
  let navigate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    navigate = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([jwtInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: Router, useValue: { navigate, createUrlTree: vi.fn() } },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => httpMock.verify());

  it('añade el header Authorization cuando hay token', () => {
    localStorage.setItem('peluqueria_token', 'jwt-xyz');
    http.get('/data').subscribe();
    const req = httpMock.expectOne('/data');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-xyz');
    req.flush({});
  });

  it('no añade header cuando no hay token', () => {
    http.get('/data').subscribe();
    const req = httpMock.expectOne('/data');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('un 403 es falta de permiso: ni renueva ni cierra sesión, y el error llega a la pantalla', () => {
    localStorage.setItem('peluqueria_token', 'vigente');
    localStorage.setItem('peluqueria_refresh', 'r1');
    let error: HttpErrorResponse | undefined;
    http.get('/data').subscribe({ error: (e) => (error = e) });
    httpMock
      .expectOne('/data')
      .flush({ error: 'No tienes permiso.' }, { status: 403, statusText: 'Forbidden' });

    expect(error?.status).toBe(403);
    expect(error?.error).toEqual({ error: 'No tienes permiso.' });
    expect(auth.getRefreshToken()).toBe('r1');
    expect(navigate).not.toHaveBeenCalled();
    // afterEach verify() confirma que no se llamó a /auth/refresh.
  });

  it.each([400, 401, 403])('si tras renovar la petición responde %i, no cierra sesión', (status) => {
    localStorage.setItem('peluqueria_token', 'viejo');
    localStorage.setItem('peluqueria_refresh', 'r1');
    let error: HttpErrorResponse | undefined;
    http.get('/data').subscribe({ error: (e) => (error = e) });
    httpMock.expectOne('/data').flush(null, { status: 401, statusText: 'Unauthorized' });
    httpMock.expectOne(`${API}/auth/refresh`).flush(authResponse());
    httpMock.expectOne('/data').flush(null, { status, statusText: 'Error' });

    expect(error?.status).toBe(status);
    expect(auth.getRefreshToken()).toBe('r2');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('sin refresh token, un 401 cierra sesión y redirige', () => {
    const logout = vi.spyOn(auth, 'logout');
    http.get('/data').subscribe({ error: () => {} });
    httpMock.expectOne('/data').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('un 500 NO cierra sesión (propaga el error tal cual)', () => {
    const logout = vi.spyOn(auth, 'logout');
    let errored = false;
    http.get('/data').subscribe({ error: () => (errored = true) });
    httpMock.expectOne('/data').flush(null, { status: 500, statusText: 'Server Error' });
    expect(logout).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(errored).toBe(true);
  });

  it('ante un 401 con refresh token, rota y reintenta la petición con el token nuevo', () => {
    localStorage.setItem('peluqueria_token', 'viejo');
    localStorage.setItem('peluqueria_refresh', 'r1');
    let result: unknown;
    http.get('/data').subscribe((d) => (result = d));

    httpMock.expectOne('/data').flush(null, { status: 401, statusText: 'Unauthorized' });

    const refresh = httpMock.expectOne(`${API}/auth/refresh`);
    expect(refresh.request.body).toEqual({ refreshToken: 'r1' });
    refresh.flush(authResponse({ token: 'jwt-nuevo', refreshToken: 'r2' }));

    const retry = httpMock.expectOne('/data');
    expect(retry.request.headers.get('Authorization')).toBe('Bearer jwt-nuevo');
    retry.flush({ ok: true });

    expect(result).toEqual({ ok: true });
    expect(navigate).not.toHaveBeenCalled();
  });

  it('si la rotación falla, cierra sesión y redirige', () => {
    localStorage.setItem('peluqueria_token', 'viejo');
    localStorage.setItem('peluqueria_refresh', 'r1');
    const logout = vi.spyOn(auth, 'logout');
    let errored = false;
    http.get('/data').subscribe({ error: () => (errored = true) });

    httpMock.expectOne('/data').flush(null, { status: 401, statusText: 'Unauthorized' });
    httpMock.expectOne(`${API}/auth/refresh`).flush(null, { status: 401, statusText: 'Unauthorized' });
    // logout() revoca el refresh (best-effort) porque aún está en el almacén.
    httpMock.expectOne(`${API}/auth/logout`).flush({});

    expect(logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/login']);
    expect(errored).toBe(true);
  });

  it.each([0, 502])('si la rotación falla por conexión (%i), conserva la sesión y se recupera después', (status) => {
    localStorage.setItem('peluqueria_token', 'viejo');
    localStorage.setItem('peluqueria_refresh', 'r1');
    let error: HttpErrorResponse | undefined;
    http.get('/data').subscribe({ error: (e) => (error = e) });
    httpMock.expectOne('/data').flush(null, { status: 401, statusText: 'Unauthorized' });
    const rotacion = httpMock.expectOne(`${API}/auth/refresh`);
    if (status === 0) {
      rotacion.error(new ProgressEvent('error'));
    } else {
      rotacion.flush(null, { status, statusText: 'Bad Gateway' });
    }

    // Llega el fallo de conexión, no el 401: es lo que de verdad ha pasado.
    expect(error?.status).toBe(status);
    expect(auth.getRefreshToken()).toBe('r1');
    expect(navigate).not.toHaveBeenCalled();

    // Vuelve la conexión: se renueva sin pasar por el login.
    let result: unknown;
    http.get('/data').subscribe((d) => (result = d));
    httpMock.expectOne('/data').flush(null, { status: 401, statusText: 'Unauthorized' });
    httpMock.expectOne(`${API}/auth/refresh`).flush(authResponse());
    httpMock.expectOne('/data').flush({ ok: true });
    expect(result).toEqual({ ok: true });
  });

  it('si la sesión cambió durante la rotación, ni cierra la nueva ni reintenta', () => {
    localStorage.setItem('peluqueria_token', 'viejo');
    localStorage.setItem('peluqueria_refresh', 'r1');
    let errored = false;
    http.get('/data').subscribe({ error: () => (errored = true) });
    httpMock.expectOne('/data').flush(null, { status: 401, statusText: 'Unauthorized' });
    const rotacion = httpMock.expectOne(`${API}/auth/refresh`);

    // Entretanto se cerró esa sesión y entró otra persona.
    localStorage.setItem('peluqueria_token', 'jwt-otra');
    localStorage.setItem('peluqueria_refresh', 'r-otra');
    rotacion.flush(authResponse());
    httpMock.expectOne(`${API}/auth/logout`).flush({});

    expect(errored).toBe(true);
    expect(auth.getToken()).toBe('jwt-otra');
    expect(auth.getRefreshToken()).toBe('r-otra');
    expect(navigate).not.toHaveBeenCalled();
    // afterEach verify() confirma que /data no se repitió con el token de otra sesión.
  });

  it('varias peticiones que caducan a la vez comparten una sola rotación', () => {
    localStorage.setItem('peluqueria_token', 'viejo');
    localStorage.setItem('peluqueria_refresh', 'r1');
    const ok: unknown[] = [];
    http.get('/data/1').subscribe((d) => ok.push(d));
    http.get('/data/2').subscribe((d) => ok.push(d));

    const caidas = httpMock.match((r) => r.url === '/data/1' || r.url === '/data/2');
    expect(caidas.length).toBe(2);
    caidas.forEach((req) => req.flush(null, { status: 401, statusText: 'Unauthorized' }));

    // Una sola rotación pese a los dos 401.
    httpMock
      .expectOne(`${API}/auth/refresh`)
      .flush(authResponse({ token: 'jwt-nuevo', refreshToken: 'r2' }));

    const reintentos = httpMock.match((r) => r.url === '/data/1' || r.url === '/data/2');
    expect(reintentos.length).toBe(2);
    reintentos.forEach((req) => {
      expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-nuevo');
      req.flush({ ok: true });
    });
    expect(ok.length).toBe(2);
  });

  it('un 401 en una llamada /auth/* NO intenta refrescar', () => {
    localStorage.setItem('peluqueria_refresh', 'r1');
    let errored = false;
    http.post(`${API}/auth/login`, {}).subscribe({ error: () => (errored = true) });
    httpMock.expectOne(`${API}/auth/login`).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(errored).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
    // afterEach http.verify() confirma que NO se llamó a /auth/refresh.
  });
});
