import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import {
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  filter,
  of,
  switchMap,
  tap,
  map,
  take
} from 'rxjs';
import { LibroBiblioteca, LibroBusqueda, RegistroUsuarioResumen } from '../../core/models/libro.model';
import { AuthService } from '../../core/services/auth.service';
import { LibrosApiService } from '../../core/services/libros-api.service';
import { BookActionModal } from '../../shared/book-action-modal/book-action-modal';
import { LoginModal } from '../../shared/login-modal/login-modal';
import { BookCover } from "../../shared/book-cover/book-cover";

@Component({
  selector: 'app-home',
  imports: [BookActionModal, LoginModal, BookCover],
  templateUrl: './home.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Home implements OnInit {
  private readonly librosApi = inject(LibrosApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly busquedaInput$ = new Subject<string>();

  protected readonly termino = signal('');
  protected readonly resultados = signal<LibroBusqueda[]>([]);
  protected readonly buscando = signal(false);

  protected readonly sugerencias = signal<LibroBusqueda[]>([]);
  protected readonly generosSugeridos = signal<string[]>([]);
  protected readonly cargandoSugerencias = signal(true);

  protected readonly libroParaAgregar = signal<LibroBusqueda | null>(null);
  protected readonly mostrarLogin = signal(false);

  private readonly authCargando$ = toObservable(this.auth.cargando);

ngOnInit(): void {
    this.configurarBuscador();
    this.cargarSugerencias(false);
  }


  private configurarBuscador(): void {
    this.busquedaInput$
      .pipe(
        map(val => val.trim()),
        debounceTime(350),
        distinctUntilChanged(),
        tap(q => {
          if (q.length < 2) {
            this.resultados.set([]);
            this.buscando.set(false);
          }
        }),
        filter(q => q.length >= 2),
        tap(() => this.buscando.set(true)),
        switchMap(q =>
          this.librosApi.buscar(q, 12).pipe(catchError(() => of([] as LibroBusqueda[])))
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(libros => {
        this.resultados.set(libros);
        this.buscando.set(false);
      });
  }

  protected onInputBusqueda(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.termino.set(valor);
    this.busquedaInput$.next(valor);
  }

  protected limpiarBusqueda(): void {
    this.termino.set('');
    this.resultados.set([]);
    this.busquedaInput$.next('');
  }

  protected cargarSugerencias(forzar = true): void {
    this.cargandoSugerencias.set(true);
    this.librosApi
      .obtenerSugerencias(12, forzar)
      .pipe(
        catchError(() => of({ generos_usados: [], libros: [] })),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(res => {
        this.generosSugeridos.set(res.generos_usados);
        this.sugerencias.set(res.libros);
        this.cargandoSugerencias.set(false);
      });
  }

  protected seleccionarLibro(libro: LibroBusqueda): void {
    if (libro.registro_usuario) {
      this.router.navigate(['/biblioteca', libro.registro_usuario.id]);
      return;
    }

    if (!this.auth.autenticado()) {
      this.mostrarLogin.set(true);
      return;
    }

    this.libroParaAgregar.set(libro);
  }

  protected onLibroGuardado(creado: LibroBiblioteca): void {
    const resumen: RegistroUsuarioResumen = {
      id: creado.id,
      estado: creado.estado,
      puntaje: creado.puntaje
    };

    const actualizar = (lista: LibroBusqueda[]) =>
      lista.map(item =>
        item.google_book_id === creado.google_book_id ? { ...item, registro_usuario: resumen } : item
      );

    this.resultados.update(actualizar);
    this.sugerencias.update(actualizar);
    this.libroParaAgregar.set(null);
  }

  protected etiquetaEstado(reg: RegistroUsuarioResumen): string {
    if (reg.estado === 'quiero_leer') return 'En tu lista de deseados';
    if (reg.estado === 'leyendo') return 'Leyendo actualmente';
    return reg.puntaje !== null ? `Ya leído (${reg.puntaje} pts)` : 'Ya leído';
  }
}

function mapTrim() {
  return (source: Subject<string>) =>
    source.pipe(
      switchMap(val => of(val.trim()))
    );
}