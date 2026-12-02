import { Injectable, computed, signal } from '@angular/core';
import { createAuthClient } from 'better-auth/client';
import { Observable, catchError, defer, from, map, of, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  image?: string | null;
}

const SESSION_TOKEN_KEY = 'stroke_neon_session_token';
const JWT_TOKEN_KEY = 'stroke_neon_jwt';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly client = createAuthClient({
    baseURL: environment.neonAuthUrl,
    fetchOptions: { credentials: 'include' }
  });

  readonly user = signal<AuthUser | null>(null);
  readonly token = signal<string | null>(localStorage.getItem(JWT_TOKEN_KEY));
  readonly cargando = signal<boolean>(true);
  readonly autenticado = computed(() => this.user() !== null);

  cargarSesion(): Observable<AuthUser | null> {
    this.cargando.set(true);

    const params = new URLSearchParams(window.location.search);
    const verifier = params.get('neon_auth_session_verifier');
    const sessionGuardada = localStorage.getItem(SESSION_TOKEN_KEY);

    const url = new URL(`${environment.neonAuthUrl}/get-session`);
    if (verifier) {
      url.searchParams.set('neon_auth_session_verifier', verifier);
    }

    const headers: Record<string, string> = {};
    if (sessionGuardada) {
      headers['Authorization'] = `Bearer ${sessionGuardada}`;
    }

    return defer(() =>
      from(fetch(url.toString(), { credentials: 'include', headers }))
    ).pipe(
      switchMap(res => {
        const headerSession = res.headers.get('set-auth-token');
        const headerJwt = res.headers.get('set-auth-jwt');

        if (headerSession) localStorage.setItem(SESSION_TOKEN_KEY, headerSession);
        if (headerJwt) localStorage.setItem(JWT_TOKEN_KEY, headerJwt);

        if (!res.ok) {
          this.limpiarEstadoLocal();
          return of(null);
        }

        return from(res.json()).pipe(
          switchMap((data: { user?: AuthUser; session?: { token?: string } } | null) => {
            if (!data?.user) {
              this.limpiarEstadoLocal();
              return of(null);
            }

            if (verifier) {
              params.delete('neon_auth_session_verifier');
              const limpia = params.toString();
              const nuevaUrl = limpia
                ? `${window.location.pathname}?${limpia}`
                : window.location.pathname;
              window.history.replaceState({}, '', nuevaUrl);
            }

            const usuario: AuthUser = {
              id: data.user.id,
              email: data.user.email,
              name: data.user.name,
              image: data.user.image ?? null
            };

            const sessionToken =
              headerSession || data.session?.token || localStorage.getItem(SESSION_TOKEN_KEY);
            if (sessionToken) {
              localStorage.setItem(SESSION_TOKEN_KEY, sessionToken);
            }

            const jwtActual = headerJwt || localStorage.getItem(JWT_TOKEN_KEY);
            if (jwtActual) {
              this.user.set(usuario);
              this.token.set(jwtActual);
              return of(usuario);
            }

            return this.obtenerJwtDesdeSession(sessionToken).pipe(
              map(jwt => {
                this.user.set(usuario);
                this.token.set(jwt);
                return usuario;
              })
            );
          })
        );
      }),
      catchError(() => {
        this.limpiarEstadoLocal();
        return of(null);
      }),
      tap(() => this.cargando.set(false))
    );
  }

  loginConGoogle(): Observable<unknown> {
    return defer(() =>
      from(
        this.client.signIn.social({
          provider: 'google',
          callbackURL: window.location.origin
        })
      )
    );
  }

  cerrarSesion(): Observable<unknown> {
    const sessionToken = localStorage.getItem(SESSION_TOKEN_KEY);
    const headers: Record<string, string> = {};
    if (sessionToken) {
      headers['Authorization'] = `Bearer ${sessionToken}`;
    }

    return defer(() =>
      from(
        fetch(`${environment.neonAuthUrl}/sign-out`, {
          method: 'POST',
          credentials: 'include',
          headers
        })
      )
    ).pipe(
      catchError(() => of(null)),
      tap(() => this.limpiarEstadoLocal())
    );
  }

  private obtenerJwtDesdeSession(sessionToken: string | null): Observable<string | null> {
    if (!sessionToken) return of(null);

    return defer(() =>
      from(
        fetch(`${environment.neonAuthUrl}/token`, {
          credentials: 'include',
          headers: { Authorization: `Bearer ${sessionToken}` }
        })
      )
    ).pipe(
      switchMap(res => (res.ok ? from(res.json()) : of(null))),
      map((data: { token?: string } | null) => {
        const jwt = data?.token ?? null;
        if (jwt) localStorage.setItem(JWT_TOKEN_KEY, jwt);
        return jwt;
      }),
      catchError(() => of(null))
    );
  }

  private limpiarEstadoLocal(): void {
    localStorage.removeItem(SESSION_TOKEN_KEY);
    localStorage.removeItem(JWT_TOKEN_KEY);
    this.user.set(null);
    this.token.set(null);
  }
}