import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import {
  CitaService,
  ClaveModulo,
  ModuloService,
  PeluqueroService,
  Servicio,
  ServicioService,
} from '@peluqueria/core';
import { of, throwError } from 'rxjs';
import { AgendarPage } from './agendar.page';

const S1: Servicio = { idServicio: 1, nombre: 'Corte', precio: 15, duracion: 30, activo: true };
const S2: Servicio = { idServicio: 2, nombre: 'Tinte', precio: 40, duracion: 90, activo: true };
const INACTIVO: Servicio = { idServicio: 9, nombre: 'Viejo', precio: 5, duracion: 15, activo: false };


/**
 * Todos los modulos encendidos, que es como nace un negocio. Los tests que apagan alguno lo
 * dicen pasandolo aqui.
 */
function dobleModulos(apagados: ClaveModulo[] = []) {
  return {
    activo: (clave: ClaveModulo) => signal(!apagados.includes(clave)),
    estaActivo: (clave: ClaveModulo) => !apagados.includes(clave),
  };
}

function setup(opts: {
  servicioIdQuery?: string | null;
  peluqueroIdQuery?: string | null;
  cita?: Partial<Record<keyof CitaService, unknown>>;
  listar?: ReturnType<typeof vi.fn>;
  /** Modulos que este negocio NO tiene. Por defecto los tiene todos. */
  modulosApagados?: ClaveModulo[];
} = {}) {
  const citaSvc = {
    disponibilidad: vi.fn().mockReturnValue(of(['09:00', '09:30'])),
    diasCerrados: vi.fn().mockReturnValue(of([{ fecha: '2026-07-05', motivo: 'Cerrado (domingo)' }])),
    agendar: vi.fn(),
    ...opts.cita,
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: CitaService, useValue: citaSvc },
      { provide: ModuloService, useValue: dobleModulos(opts.modulosApagados) },
      { provide: ServicioService, useValue: { listar: opts.listar ?? vi.fn().mockReturnValue(of([S1, S2, INACTIVO])) } },
      { provide: PeluqueroService, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            queryParamMap: convertToParamMap({
              ...(opts.servicioIdQuery == null ? {} : { servicioId: opts.servicioIdQuery }),
              ...(opts.peluqueroIdQuery == null ? {} : { peluqueroId: opts.peluqueroIdQuery }),
            }),
          },
        },
      },
    ],
  });
  const router = TestBed.inject(Router);
  const nav = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  const c = TestBed.runInInjectionContext(() => new AgendarPage()) as any;
  return { c, nav, navigate, citaSvc };
}

describe('AgendarPage', () => {
  it('marca solo la hora elegida y borra la selección al cambiar de día', () => {
    setup({ servicioIdQuery: '1' });
    const fixture = TestBed.createComponent(AgendarPage);
    fixture.detectChanges();
    fixture.componentInstance.onFechaChange('2026-07-01');
    fixture.detectChanges();
    const seleccion = () => Array.from(
      fixture.nativeElement.querySelectorAll('.slots-grid button[aria-pressed="true"]'),
      (el: HTMLElement) => el.textContent?.trim(),
    );
    const botones = fixture.nativeElement.querySelectorAll('.slots-grid button');
    botones[0].click();
    fixture.detectChanges();
    expect(seleccion()).toEqual(['09:00']);
    botones[1].click();
    fixture.detectChanges();
    expect(seleccion()).toEqual(['09:30']);
    fixture.componentInstance.onFechaChange('2026-07-02');
    fixture.detectChanges();
    expect(seleccion()).toEqual([]);
  });

  it('ngOnInit preselecciona el servicio del query y carga solo activos', () => {
    const { c } = setup({ servicioIdQuery: '2' });
    c.ngOnInit();
    expect(c.servicioId()).toBe(2);
    expect(c.servicios().map((s: Servicio) => s.idServicio)).toEqual([1, 2]);
  });

  it('servicioSeleccionado deriva del servicioId', () => {
    const { c } = setup({ servicioIdQuery: '1' });
    c.ngOnInit();
    expect(c.servicioSeleccionado()?.nombre).toBe('Corte');
  });

  it('onFechaChange con servicio cargado pide disponibilidad', () => {
    const { c, citaSvc } = setup({ servicioIdQuery: '1' });
    c.ngOnInit();
    c.onFechaChange('2026-07-01');
    expect(c.fecha()).toBe('2026-07-01');
    expect(citaSvc.disponibilidad).toHaveBeenCalledWith('2026-07-01', 1, undefined);
    expect(c.slots()).toEqual(['09:00', '09:30']);
  });

  it('onFechaChange recorta el ISO completo que emite ion-datetime', () => {
    const { c } = setup({ servicioIdQuery: '1' });
    c.ngOnInit();
    c.onFechaChange('2026-07-01T00:00:00');
    expect(c.fecha()).toBe('2026-07-01');
  });

  it('esFechaHabilitada deshabilita los días cerrados y deja el resto', () => {
    const { c } = setup({});
    c.ngOnInit();
    const habilitada = c.esFechaHabilitada();
    expect(habilitada('2026-07-05')).toBe(false);
    expect(habilitada('2026-07-05T00:00:00')).toBe(false);
    expect(habilitada('2026-07-06')).toBe(true);
  });

  it('onServicioChange con fecha cargada pide disponibilidad y resetea el slot', () => {
    const { c, citaSvc } = setup({});
    c.ngOnInit();
    c.fecha.set('2026-07-02');
    c.slotSeleccionado.set('10:00');
    c.onServicioChange(2);
    expect(c.servicioId()).toBe(2);
    expect(c.slotSeleccionado()).toBe('');
    expect(citaSvc.disponibilidad).toHaveBeenCalledWith('2026-07-02', 2, undefined);
  });

  it('onPeluqueroChange recarga los slots pasando el peluqueroId', () => {
    const disponibilidad = vi.fn().mockReturnValue(of(['09:00', '09:30']));
    const { c } = setup({ cita: { disponibilidad }, servicioIdQuery: '1' });
    c.ngOnInit();
    c.fecha.set('2026-07-01');
    disponibilidad.mockClear();
    c.onPeluqueroChange(3);
    expect(c.peluqueroId()).toBe(3);
    expect(c.slotSeleccionado()).toBe('');
    expect(disponibilidad).toHaveBeenCalledWith('2026-07-01', 1, 3);
  });

  it('con «Cualquiera» (peluquero null) agenda sin peluqueroId', () => {
    const agendar = vi.fn().mockReturnValue(of({ idCita: 7 }));
    const { c } = setup({ cita: { agendar }, servicioIdQuery: '1' });
    c.ngOnInit();
    c.onPeluqueroChange(null);
    c.fecha.set('2026-07-01');
    c.slotSeleccionado.set('09:00');
    c.confirmar();
    expect(agendar).toHaveBeenCalledWith({ servicioId: 1, peluqueroId: undefined, fechaHora: '2026-07-01T09:00:00' });
    expect(c.peluqueroId()).toBeNull();
  });

  it('confirmar no hace nada si faltan datos', () => {
    const agendar = vi.fn();
    const { c } = setup({ cita: { agendar } });
    c.confirmar();
    expect(agendar).not.toHaveBeenCalled();
  });

  it('confirmar agenda y marca éxito', () => {
    const agendar = vi.fn().mockReturnValue(of({ idCita: 5 }));
    const { c } = setup({ cita: { agendar }, servicioIdQuery: '1' });
    c.ngOnInit();
    c.fecha.set('2026-07-01');
    c.slotSeleccionado.set('09:00');
    c.confirmar();
    expect(agendar).toHaveBeenCalledWith({ servicioId: 1, peluqueroId: undefined, fechaHora: '2026-07-01T09:00:00' });
    expect(c.exito()).toBe(true);
  });

  it('confirmar con 409 muestra horario no disponible', () => {
    const agendar = vi.fn().mockReturnValue(throwError(() => ({ status: 409 })));
    const { c } = setup({ cita: { agendar }, servicioIdQuery: '1' });
    c.ngOnInit();
    c.fecha.set('2026-07-01');
    c.slotSeleccionado.set('09:00');
    c.confirmar();
    expect(c.error()).toContain('ya no está disponible');
    expect(c.loadingSubmit()).toBe(false);
  });

  it('confirmar con otro error muestra error genérico', () => {
    const agendar = vi.fn().mockReturnValue(throwError(() => ({ status: 500 })));
    const { c } = setup({ cita: { agendar }, servicioIdQuery: '1' });
    c.ngOnInit();
    c.fecha.set('2026-07-01');
    c.slotSeleccionado.set('09:00');
    c.confirmar();
    expect(c.error()).toContain('Error al agendar');
  });

  // ---- Ida y vuelta a «El equipo» (fase 5) ----

  it('ngOnInit preselecciona el peluquero con el que se vuelve del equipo', () => {
    const { c } = setup({ peluqueroIdQuery: '3' });
    c.ngOnInit();

    expect(c.peluqueroId()).toBe(3);
  });

  it('sin peluquero en la URL se queda en «Cualquiera»', () => {
    const { c } = setup({ servicioIdQuery: '1' });
    c.ngOnInit();

    expect(c.peluqueroId()).toBeNull();
  });

  it('ver el equipo se lleva el servicio ya elegido', () => {
    // Si no, entrar a mirar quién lo hace obligaría a volver a elegir el servicio.
    const { c, navigate } = setup({ servicioIdQuery: '2' });
    c.ngOnInit();

    c.verEquipo();

    expect(navigate).toHaveBeenCalledWith(['/tabs/equipo'], { queryParams: { servicioId: 2 } });
  });

  it('ver el equipo sin servicio elegido no manda un parámetro vacío', () => {
    const { c, navigate } = setup();
    c.ngOnInit();

    c.verEquipo();

    expect(navigate).toHaveBeenCalledWith(['/tabs/equipo'], { queryParams: {} });
  });

  it('sin el modulo del equipo no se ofrece verlo antes de elegir', () => {
    // El selector de peluquero sigue: lo que se apaga es presentar a la gente, no la agenda.
    expect(setup({ modulosApagados: ['EQUIPO_CV'] }).c.conEquipo()).toBe(false);
  });

  it('con el modulo encendido si', () => {
    expect(setup().c.conEquipo()).toBe(true);
  });
});
