import { describe, expect, it } from 'vitest';
import { formatDuration, formatTimecode } from './time';

describe('formatTimecode', () => {
  it('formatea el inicio del media', () => {
    expect(formatTimecode(0)).toBe('0:00.00');
  });

  it('formatea centésimas', () => {
    expect(formatTimecode(3.48)).toBe('0:03.48');
  });

  it('acarrea a minutos', () => {
    expect(formatTimecode(61.5)).toBe('1:01.50');
  });

  it('redondea hacia el siguiente segundo', () => {
    expect(formatTimecode(59.999)).toBe('1:00.00');
  });

  it('añade horas solo cuando existen', () => {
    expect(formatTimecode(3661.5)).toBe('1:01:01.50');
  });

  it('trata valores inválidos como cero', () => {
    expect(formatTimecode(-5)).toBe('0:00.00');
    expect(formatTimecode(Number.NaN)).toBe('0:00.00');
    expect(formatTimecode(Number.POSITIVE_INFINITY)).toBe('0:00.00');
  });
});

describe('formatDuration', () => {
  it('usa segundos con un decimal', () => {
    expect(formatDuration(4820)).toBe('4.8 s');
  });

  it('cambia a minutos por encima de un minuto', () => {
    expect(formatDuration(185_000)).toBe('3 min');
  });

  it('nunca devuelve negativos', () => {
    expect(formatDuration(-1)).toBe('0.0 s');
  });
});
