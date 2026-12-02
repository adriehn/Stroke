import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  linkedSignal,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LibrosApiService } from '../../core/services/libros-api.service';

const PALETAS_TAPA = [
  'from-stone-800 to-stone-950 text-amber-50 border-amber-400/30',
  'from-red-950 to-stone-950 text-rose-50 border-rose-400/30',
  'from-slate-800 to-slate-950 text-sky-50 border-sky-400/30',
  'from-emerald-950 to-stone-950 text-emerald-50 border-emerald-400/30',
  'from-amber-950 to-stone-950 text-amber-100 border-amber-400/30',
  'from-indigo-950 to-slate-950 text-indigo-50 border-indigo-400/30'
] as const;

@Component({
  selector: 'app-book-cover',
  templateUrl: './book-cover.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-full w-full'
  }
})
export class BookCover implements OnInit {
  private readonly librosApi = inject(LibrosApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly titulo = input.required<string>();
  readonly autores = input<string[]>([]);
  readonly urlPortada = input<string | null>(null);
  readonly compacto = input<boolean>(false);

  private readonly portadaAlternativa = signal<string | null>(null);
  protected readonly srcFinal = computed(() => this.urlPortada() ?? this.portadaAlternativa());
  protected readonly mostrarImagen = linkedSignal(() => Boolean(this.srcFinal()));

  protected readonly paletaClase = computed(() => {
    const texto = this.titulo();
    let hash = 0;
    for (let i = 0; i < texto.length; i++) {
      hash = (hash * 31 + texto.charCodeAt(i)) >>> 0;
    }
    return PALETAS_TAPA[hash % PALETAS_TAPA.length];
  });

  ngOnInit(): void {
    if (!this.urlPortada()) {
      this.librosApi
        .buscarPortadaAlternativa(this.titulo(), this.autores()[0] ?? '')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(url => {
          if (url) this.portadaAlternativa.set(url);
        });
    }
  }

  protected onImageLoad(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img.naturalWidth <= 1 || img.naturalHeight <= 1) {
      this.mostrarImagen.set(false);
    }
  }

  protected onImageError(): void {
    this.mostrarImagen.set(false);
  }
}