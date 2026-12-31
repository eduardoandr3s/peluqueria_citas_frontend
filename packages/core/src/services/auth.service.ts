import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, finalize, shareReplay, tap, throwError } from 'rxjs';
import { API_URL } from '../api.config';
import { AuthResponse, LoginRequest, SessionUser } from '../models/auth.model';
import { UsuarioRequest } from '../models/usuario.model';
import { STORAGE_KEYS, TOKEN_STORAGE } from './token-storage';

/**
 * La sesión que se estaba renovando ya no es la vigente: se cerró, o entró otra persona,
 * mientras la respuesta venía de camino. No es un rechazo del servidor, así que quien lo
 * reciba **no debe cerrar sesión**: o ya está cerrada, o la que hay es otra y es válida.
 */
export class SesionSustituidaError extends Error {
  constructor() {
    super('La sesión que se estaba renovando ya no está activa.');
    this.name = 'SesionSustituidaError';
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${inject(API_URL)}/auth`;
  private readonly storage = inject(TOKEN_STORAGE);

  private readonly _user = signal<SessionUser | null>(this.loadUser());

  /**
   * URL firmada del avatar de la sesión, cuando alguien la ha resuelto ya.
   *
   * No se persiste con el resto de la sesión a propósito: la URL caduca (el bucket
   * es privado), así que guardarla dejaría un enlace muerto en el almacén. Vive
   * aquí, y no en cada pantalla, para que al cambiar la foto en el perfil se
   * actualice también donde se muestre en la cabecera.
   */
  private readonly _avatarUrl = signal<string | null>(null);

  /** Usuario de la sesión actual (o null). */
  readonly user = this._user.asReadonly();
  readonly avatarUrl = this._avatarUrl.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);
  readonly isAdmin = computed(() => this._user()?.rol === 'ADMIN');
  readonly isPeluquero = computed(() => this._user()?.rol === 'PELUQUERO');
  /**
   * Personal del negocio: ADMIN o PELUQUERO. Es lo que abre el panel; dentro, cada
   * pantalla sigue pidiendo el rol que le corresponde. Ocultar en el cliente no es
   * seguridad: quien decide sigue siendo el backend.
   */
  readonly isStaff = computed(() => {
    const rol = this._user()?.rol;
    return rol === 'ADMIN' || rol === 'PELUQUERO';
  });

  /**
   * Rotación en curso compartida: si varias peticiones caducan a la vez,
   * reutilizan una sola llamada a `/auth/refresh` en lugar de lanzar una cada una.
   */
  private refreshInFlight$: Observable<AuthResponse> | null = null;

  /** Autentica contra el backend y guarda access token + refresh + datos de sesión. */
  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/login`, credentials)
      .pipe(tap((res) => this.storeSession(res)));
  }

  /** Registra un nuevo usuario (se crea con rol USER en el backend). */
  registro(data: UsuarioRequest): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/registro`, data);
  }

  /**
   * Solicita el envío del correo de recuperación. El backend responde siempre 200
   * (anti-enumeración), por lo que la UI no debe revelar si el email existe.
   */
  recuperarPassword(email: string): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/recuperar`, { email });
  }

  /** Restablece la contraseña con el token recibido por correo. */
  resetPassword(token: string, password: string): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/reset`, { token, password });
  }

  /**
   * Renueva el access token a partir del refresh token (rotación con detección de
   * reuso en el backend). Si varias peticiones caducan a la vez, todas comparten
   * la misma llamada en vuelo. Falla si no hay refresh token guardado.
   *
   * La respuesta solo se guarda si el almacén sigue teniendo el refresh que se envió. Si
   * no, la sesión se cerró entretanto y guardarla la resucitaría: se falla con
   * {@link SesionSustituidaError}. Se compara con el almacén, y no con una marca en
   * memoria, para que valga también si el cierre fue en otra pestaña.
   */
  refresh(): Observable<AuthResponse> {
    if (!this.refreshInFlight$) {
      const refreshToken = this.getRefreshToken();
      if (!refreshToken) {
        return throwError(() => new Error('No hay refresh token disponible.'));
      }
      this.refreshInFlight$ = this.http
        .post<AuthResponse>(`${this.apiUrl}/refresh`, { refreshToken })
        .pipe(
          tap((res) => {
            if (this.getRefreshToken() !== refreshToken) {
              // El logout revocó el refresh anterior, no este, que acaba de nacer y
              // valdría 30 días sin que nadie lo tuviera.
              this.revocar(res.refreshToken);
              throw new SesionSustituidaError();
            }
            this.storeSession(res);
          }),
          finalize(() => (this.refreshInFlight$ = null)),
          shareReplay({ bufferSize: 1, refCount: true }),
        );
    }
    return this.refreshInFlight$;
  }

  /**
   * Cierra la sesión: revoca el refresh token en el backend (best-effort, no
   * bloquea ni propaga errores) y limpia el estado del cliente.
   */
  logout(): void {
    const refreshToken = this.getRefreshToken();
    if (refreshToken) {
      this.revocar(refreshToken);
    }
    this.storage.remove(STORAGE_KEYS.token);
    this.storage.remove(STORAGE_KEYS.refresh);
    this.storage.remove(STORAGE_KEYS.user);
    this._user.set(null);
    this._avatarUrl.set(null);
  }

  /** Publica la URL del avatar ya resuelta (o null al quitarlo). */
  setAvatarUrl(url: string | null): void {
    this._avatarUrl.set(url ?? null);
  }

  getToken(): string | null {
    return this.storage.get(STORAGE_KEYS.token);
  }

  getRefreshToken(): string | null {
    return this.storage.get(STORAGE_KEYS.refresh);
  }

  /**
   * Rehidrata la sesión desde el almacén. Necesario tras `TokenStorage.init()` en
   * plataformas con almacén asíncrono (móvil), donde la sesión no está disponible
   * en el momento de construir el servicio.
   */
  restoreSession(): void {
    this._user.set(this.loadUser());
  }

  /** Revoca un refresh token en el backend. Best-effort: no bloquea ni propaga errores. */
  private revocar(refreshToken: string): void {
    this.http.post(`${this.apiUrl}/logout`, { refreshToken }).subscribe({ error: () => {} });
  }

  private storeSession(res: AuthResponse): void {
    // Si entra otra persona, su avatar no es el que hubiera cargado antes. Se compara
    // el email en vez de limpiar siempre porque esto también corre en cada `refresh()`,
    // y ahí la foto de la cabecera debe quedarse donde está.
    if (this._user()?.email !== res.email) {
      this._avatarUrl.set(null);
    }
    this.storage.set(STORAGE_KEYS.token, res.token);
    this.storage.set(STORAGE_KEYS.refresh, res.refreshToken);
    const user: SessionUser = { email: res.email, nombre: res.nombre, rol: res.rol };
    this.storage.set(STORAGE_KEYS.user, JSON.stringify(user));
    this._user.set(user);
  }

  private loadUser(): SessionUser | null {
    const raw = this.storage.get(STORAGE_KEYS.user);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as SessionUser;
    } catch {
      return null;
    }
  }
}
