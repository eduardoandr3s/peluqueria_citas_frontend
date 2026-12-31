import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '@peluqueria/core';
import { AuthLayout } from '../auth-layout';

@Component({
  selector: 'app-recuperar',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout],
  template: `
    <app-auth-layout titulo="Recuperar contraseña" descripcion="Te enviaremos un enlace para restablecerla.">
      @if (enviado()) {
        <div class="space-y-6">
          <div class="rounded-lg bg-primary/10 px-3.5 py-3 text-sm text-main">
            Si el email está registrado, recibirás un correo con instrucciones para
            restablecer tu contraseña. Revisa también la carpeta de spam.
          </div>
          <a
            routerLink="/login"
            class="block w-full rounded-lg bg-primary px-4 py-3.5 text-center text-sm font-semibold text-ink transition hover:bg-primary-hover"
          >
            Volver a iniciar sesión
          </a>
        </div>
      } @else {
        <form
          [formGroup]="form"
          (ngSubmit)="onSubmit()"
          class="space-y-6"
        >
          <div>
            <label for="email" class="mb-1.5 block text-sm font-medium text-main">Correo electrónico</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              autocomplete="username"
              placeholder="tucorreo@ejemplo.com"
              class="w-full rounded-lg border border-[#405064] bg-surface px-3.5 py-3.5 text-sm text-main outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/30"
            />
            @if (showError()) {
              <p class="mt-1 text-xs text-error">Introduce un email válido.</p>
            }
          </div>

          @if (errorMsg()) {
            <div role="alert" class="rounded-lg bg-error/15 px-3.5 py-3.5 text-sm text-error">
              {{ errorMsg() }}
            </div>
          }

          <button
            type="submit"
            [disabled]="loading()"
            class="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3.5 text-sm font-semibold text-ink transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            @if (loading()) {
              <svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4Z" />
              </svg>
              Enviando…
            } @else {
              Enviar enlace
            }
          </button>

          <p class="text-center text-sm text-muted">
            <a routerLink="/login" class="font-medium text-primary hover:underline">
              Volver a iniciar sesión
            </a>
          </p>
        </form>
      }
    </app-auth-layout>
  `,
})
export class Recuperar {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  protected readonly loading = signal(false);
  protected readonly enviado = signal(false);
  protected readonly errorMsg = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected showError(): boolean {
    const c = this.form.controls.email;
    return c.invalid && (c.dirty || c.touched);
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMsg.set(null);

    this.auth.recuperarPassword(this.form.getRawValue().email).subscribe({
      next: () => {
        this.loading.set(false);
        // Respuesta uniforme (anti-enumeración): siempre confirmamos el envío.
        this.enviado.set(true);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMsg.set(
          err.status === 429
            ? 'Has hecho demasiadas solicitudes. Inténtalo de nuevo más tarde.'
            : 'No se pudo procesar la solicitud. Inténtalo de nuevo.',
        );
      },
    });
  }
}
