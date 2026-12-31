import { Component, inject, input } from '@angular/core';
import { NegocioService } from '@peluqueria/core';

@Component({
  selector: 'app-auth-layout',
  template: `
    <main class="grid min-h-dvh md:grid-cols-2">
      <div class="auth-photo hidden flex-col justify-end p-[5vw] md:flex">
        <div class="flex items-center gap-3 text-primary" aria-hidden="true">
          <span class="h-px w-12 bg-current"></span>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/>
            <path d="M8.2 8.2 20 20M8.2 15.8 20 4"/>
          </svg>
          <span class="h-px w-12 bg-current"></span>
        </div>
        <p class="mt-4 text-balance wrap-anywhere font-serif text-[clamp(2.6rem,4.4vw,5rem)] leading-tight tracking-tight text-white">
          {{ negocio() || 'Agenda y gestión' }}
        </p>
        <p class="mt-4 text-xs font-medium uppercase tracking-[.22em] text-primary">
          Acceso del equipo
        </p>
      </div>
      <section class="auth-panel flex items-center justify-center px-6 py-10 md:px-10">
        <div class="w-full max-w-[390px]">
          <header class="mb-9 text-center">
            <img src="logo.png" [alt]="negocio() || 'Peluquería'"
              class="mx-auto mb-6 h-24 w-auto md:h-28" />
            <h1 class="font-serif text-4xl tracking-tight text-main lg:text-[42px]">{{ titulo() }}</h1>
            <p class="mt-2 text-[15px] text-muted">{{ descripcion() }}</p>
          </header>
          <ng-content />
        </div>
      </section>
    </main>
  `,
  styles: `
    .auth-photo {
      background: linear-gradient(0deg, #040b13 0%, #040b1399 24%, transparent 52%),
        url('/barberia.webp') 44% center / cover;
    }
    .auth-panel {
      background: radial-gradient(ellipse at top, #162434, var(--color-base) 78%);
    }
  `,
})
export class AuthLayout {
  protected readonly negocio = inject(NegocioService).nombre;
  readonly titulo = input.required<string>();
  readonly descripcion = input.required<string>();
}
