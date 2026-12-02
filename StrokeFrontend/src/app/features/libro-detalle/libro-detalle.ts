import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { EditarLibroPayload, EstadoLectura, LibroBiblioteca } from '../../core/models/libro.model';
import { BibliotecaApiService } from '../../core/services/biblioteca-api.service';
import { StarRatingSlider } from '../../shared/star-rating-slider/star-rating-slider';
import { NotasCapitulo } from './notas-capitulo/notas-capitulo';
import { BookCover } from "../../shared/book-cover/book-cover";

@Component({
  selector: 'app-libro-detalle',
  imports: [RouterLink, StarRatingSlider, NotasCapitulo, BookCover],
  templateUrl: './libro-detalle.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LibroDetalle implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly bibliotecaApi = inject(BibliotecaApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly libro = signal<LibroBiblioteca | null>(null);
  protected readonly cargando = signal(true);
  protected readonly tabActiva = signal<'resumen' | 'notas'>('resumen');

  protected readonly estado = signal<EstadoLectura>('quiero_leer');
  protected readonly fechaInicio = signal<string>('');
  protected readonly fechaFin = signal<string>('');
  protected readonly puntaje = signal<number | null>(null);
  protected readonly resena = signal<string>('');

  protected readonly guardando = signal(false);
  protected readonly mensaje = signal<string | null>(null);
  protected readonly confirmarEliminar = signal(false);

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map(params => params.get('id')),
        switchMap(id => {
          if (!id) return of(null);
          return this.bibliotecaApi.listar().pipe(
            map(lista => lista.find(item => item.id === id) ?? null),
            catchError(() => of(null))
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(encontrado => {
        this.cargando.set(false);
        if (!encontrado) {
          this.router.navigateByUrl('/biblioteca');
          return;
        }
        this.sincronizarFormulario(encontrado);
      });
  }

  private sincronizarFormulario(item: LibroBiblioteca): void {
    this.libro.set(item);
    this.estado.set(item.estado);
    this.fechaInicio.set(item.fecha_inicio ?? '');
    this.fechaFin.set(item.fecha_fin ?? '');
    this.puntaje.set(item.puntaje);
    this.resena.set(item.resena ?? '');
  }

  protected cambiarEstado(nuevoEstado: EstadoLectura): void {
    this.estado.set(nuevoEstado);
    if (nuevoEstado === 'leyendo' && !this.fechaInicio()) {
      this.fechaInicio.set(this.hoyISO());
    }
    if (nuevoEstado === 'leido' && !this.fechaFin()) {
      this.fechaFin.set(this.hoyISO());
    }
  }

  protected onFechaInicio(event: Event): void {
    this.fechaInicio.set((event.target as HTMLInputElement).value);
  }

  protected onFechaFin(event: Event): void {
    this.fechaFin.set((event.target as HTMLInputElement).value);
  }

  protected onResena(event: Event): void {
    this.resena.set((event.target as HTMLTextAreaElement).value);
  }

  protected guardarCambios(): void {
    const actual = this.libro();
    if (!actual || this.guardando()) return;

    const payload: EditarLibroPayload = {
      estado: this.estado(),
      fecha_inicio: this.fechaInicio() || null,
      fecha_fin: this.estado() === 'leido' ? this.fechaFin() || null : null,
      puntaje: this.estado() === 'leido' ? this.puntaje() : null,
      resena: this.estado() === 'leido' ? this.resena().trim() || null : null
    };

    this.guardando.set(true);
    this.mensaje.set(null);

    this.bibliotecaApi
      .editar(actual.id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: actualizado => {
          this.guardando.set(false);
          this.sincronizarFormulario({ ...actual, ...actualizado });
          this.mensaje.set('Cambios guardados.');
        },
        error: err => {
          this.guardando.set(false);
          this.mensaje.set(err?.error?.error ?? 'No se pudieron guardar los cambios.');
        }
      });
  }

  protected eliminarLibro(): void {
    const actual = this.libro();
    if (!actual) return;

    this.bibliotecaApi
      .eliminar(actual.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.router.navigateByUrl('/biblioteca');
      });
  }

  private hoyISO(): string {
    return new Date().toISOString().slice(0, 10);
  }
}