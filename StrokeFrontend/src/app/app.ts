import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { PerfilApiService } from './core/services/perfil-api.service';
import { ThemeService } from './core/services/theme.service';
import { BottomNav } from './shared/bottom-nav/bottom-nav';
import { LoginModal } from './shared/login-modal/login-modal';
import { Navbar } from './shared/navbar/navbar';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navbar, BottomNav, LoginModal],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class App implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly perfilApi = inject(PerfilApiService);
  private readonly theme = inject(ThemeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly mostrarLogin = signal(false);

ngOnInit(): void {
    this.theme.aplicarTema(this.theme.temaActual());

    const teniaToken = Boolean(this.auth.token());

    if (teniaToken) {
      this.perfilApi
        .obtener()
        .pipe(
          catchError(() => of(null)),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe();
    }

    this.auth
      .cargarSesion()
      .pipe(
        switchMap(user => {
          if (!user) {
            this.perfilApi.limpiarCache();
            return of(null);
          }
          return teniaToken
            ? of(null)
            : this.perfilApi.obtener().pipe(catchError(() => of(null)));
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }
}