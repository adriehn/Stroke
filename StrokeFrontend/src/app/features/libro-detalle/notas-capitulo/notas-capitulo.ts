import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, of, switchMap, tap } from 'rxjs';
import { NotaCapitulo, NotaCapituloPayload } from '../../../core/models/libro.model';
import { BibliotecaApiService } from '../../../core/services/biblioteca-api.service';

interface EventoAutoguardado {
  notaId: string;
  payload: Partial<NotaCapituloPayload>;
}

@Component({
  selector: 'app-notas-capitulo',
  templateUrl: './notas-capitulo.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NotasCapitulo implements OnInit {
  private readonly bibliotecaApi = inject(BibliotecaApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly libroUsuarioId = input.required<string>();

  protected readonly notas = signal<NotaCapitulo[]>([]);
  protected readonly notaActivaId = signal<string | null>(null);
  protected readonly cargando = signal(true);

  protected readonly mostrandoFormNuevo = signal(false);
  protected readonly nuevoNumero = signal<number | null>(1);
  protected readonly nuevoTitulo = signal('');
  protected readonly creando = signal(false);

  protected readonly estadoGuardado = signal<'idle' | 'guardando' | 'guardado' | 'error'>('idle');

  private readonly autoguardado$ = new Subject<EventoAutoguardado>();

  protected readonly notaActiva = computed(() => {
    const id = this.notaActivaId();
    return this.notas().find(n => n.id === id) ?? null;
  });

  ngOnInit(): void {
    this.cargarNotas();
    this.iniciarAutoguardado();
  }

  private cargarNotas(): void {
    this.bibliotecaApi
      .listarNotas(this.libroUsuarioId())
      .pipe(
        catchError(() => of([] as NotaCapitulo[])),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(lista => {
        this.notas.set(lista);
        this.cargando.set(false);
        if (lista.length > 0 && !this.notaActivaId()) {
          this.notaActivaId.set(lista[0].id);
        }
      });
  }

  private iniciarAutoguardado(): void {
    this.autoguardado$
      .pipe(
        tap(() => this.estadoGuardado.set('guardando')),
        debounceTime(850),
        switchMap(({ notaId, payload }) =>
          this.bibliotecaApi.editarNota(this.libroUsuarioId(), notaId, payload).pipe(
            tap(actualizada => {
              this.notas.update(lista => lista.map(n => (n.id === notaId ? actualizada : n)));
              this.estadoGuardado.set('guardado');
            }),
            catchError(() => {
              this.estadoGuardado.set('error');
              return of(null);
            })
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }

  protected abrirFormNuevo(): void {
    this.nuevoNumero.set(this.notas().length + 1);
    this.nuevoTitulo.set('');
    this.mostrandoFormNuevo.set(true);
  }

  protected onNuevoNumero(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this.nuevoNumero.set(raw === '' ? null : Number(raw));
  }

  protected onNuevoTitulo(event: Event): void {
    this.nuevoTitulo.set((event.target as HTMLInputElement).value);
  }

  protected crearCapitulo(): void {
    if (this.creando()) return;
    this.creando.set(true);

    const payload: NotaCapituloPayload = {
      numero_capitulo: this.nuevoNumero(),
      titulo_capitulo: this.nuevoTitulo().trim() || null,
      contenido: ' '
    };

    this.bibliotecaApi
      .crearNota(this.libroUsuarioId(), payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: creada => {
          const limpia: NotaCapitulo = { ...creada, contenido: creada.contenido.trim() };
          this.notas.update(lista => [...lista, limpia]);
          this.notaActivaId.set(limpia.id);
          this.mostrandoFormNuevo.set(false);
          this.creando.set(false);
          this.estadoGuardado.set('guardado');
        },
        error: () => {
          this.creando.set(false);
        }
      });
  }

  protected actualizarCampo(
    campo: 'titulo_capitulo' | 'contenido' | 'cita_textual',
    event: Event
  ): void {
    const actual = this.notaActiva();
    if (!actual) return;

    const valor = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.notas.update(lista =>
      lista.map(n => (n.id === actual.id ? { ...n, [campo]: valor } : n))
    );

    const contenidoSeguro =
      campo === 'contenido' ? (valor.trim().length > 0 ? valor : ' ') : actual.contenido || ' ';

    this.autoguardado$.next({
      notaId: actual.id,
      payload: {
        titulo_capitulo: campo === 'titulo_capitulo' ? valor.trim() || null : actual.titulo_capitulo,
        cita_textual: campo === 'cita_textual' ? valor.trim() || null : actual.cita_textual,
        contenido: contenidoSeguro
      }
    });
  }

  protected guardarAlSalir(): void {
    const actual = this.notaActiva();
    if (!actual) return;

    this.estadoGuardado.set('guardando');
    this.bibliotecaApi
      .editarNota(this.libroUsuarioId(), actual.id, {
        titulo_capitulo: actual.titulo_capitulo?.trim() || null,
        cita_textual: actual.cita_textual?.trim() || null,
        contenido: actual.contenido.trim().length > 0 ? actual.contenido : ' '
      })
      .pipe(
        catchError(() => {
          this.estadoGuardado.set('error');
          return of(null);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(res => {
        if (res) this.estadoGuardado.set('guardado');
      });
  }

  protected eliminarCapitulo(notaId: string): void {
    this.bibliotecaApi
      .eliminarNota(this.libroUsuarioId(), notaId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const restantes = this.notas().filter(n => n.id !== notaId);
        this.notas.set(restantes);
        this.notaActivaId.set(restantes[0]?.id ?? null);
      });
  }

  protected etiquetaTab(nota: NotaCapitulo): string {
    const prefijo = nota.numero_capitulo !== null ? `Cap. ${nota.numero_capitulo}` : 'Nota';
    return nota.titulo_capitulo ? `${prefijo}: ${nota.titulo_capitulo}` : prefijo;
  }
}