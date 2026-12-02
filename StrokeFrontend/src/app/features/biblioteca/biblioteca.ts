import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { EstadoLectura, LibroBiblioteca } from '../../core/models/libro.model';
import { BibliotecaApiService } from '../../core/services/biblioteca-api.service';
import { BookCover } from '../../shared/book-cover/book-cover';

type FiltroEstado = 'todos' | EstadoLectura;

const ETIQUETAS_ESTADO: Record<EstadoLectura, string> = {
  leyendo: 'Leyendo',
  quiero_leer: 'Quiero leer',
  leido: 'Leído'
};

@Component({
  selector: 'app-biblioteca',
  imports: [RouterLink, BookCover],
  templateUrl: './biblioteca.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Biblioteca implements OnInit {
  private readonly bibliotecaApi = inject(BibliotecaApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly libros = signal<LibroBiblioteca[]>([]);
  protected readonly cargando = signal(true);
  protected readonly filtroEstado = signal<FiltroEstado>('todos');

  protected readonly librosFiltrados = computed(() => {
    const filtro = this.filtroEstado();
    const lista = this.libros();
    return filtro === 'todos' ? lista : lista.filter(item => item.estado === filtro);
  });

  ngOnInit(): void {
    this.bibliotecaApi
      .listar()
      .pipe(
        catchError(() => of([])),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(items => {
        this.libros.set(items);
        this.cargando.set(false);
      });
  }

  protected etiquetaEstado(estado: EstadoLectura): string {
    return ETIQUETAS_ESTADO[estado] ?? estado;
  }
}