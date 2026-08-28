import { describe, expect, it } from 'vitest';
import { findOverlaps, toSegments, type TranscriptionChunk } from './segments';

const chunk = (start: number, end: number | null, text: string): TranscriptionChunk => ({
  timestamp: [start, end],
  text,
});

describe('toSegments', () => {
  it('devuelve una lista vacía sin chunks', () => {
    expect(toSegments([], 10)).toEqual([]);
  });

  it('normaliza texto y asigna ids correlativos', () => {
    const segments = toSegments([chunk(0, 2, '  Hola mundo  '), chunk(2, 4, ' Segundo ')], 4);

    expect(segments).toEqual([
      { id: 'segment-1', start: 0, end: 2, text: 'Hola mundo' },
      { id: 'segment-2', start: 2, end: 4, text: 'Segundo' },
    ]);
  });

  it('descarta chunks sin texto real', () => {
    const segments = toSegments([chunk(0, 1, '   '), chunk(1, 2, 'válido')], 2);

    expect(segments).toHaveLength(1);
    expect(segments[0]?.text).toBe('válido');
  });

  it('cierra el último chunk abierto con la duración del media', () => {
    const segments = toSegments([chunk(0, null, 'sin fin')], 12.5);

    expect(segments[0]?.end).toBe(12.5);
  });

  it('cierra un chunk abierto intermedio con el inicio del siguiente', () => {
    const segments = toSegments([chunk(0, null, 'uno'), chunk(3, 5, 'dos')], 5);

    expect(segments[0]?.end).toBe(3);
  });

  it('corrige timestamps invertidos con una duración mínima', () => {
    const segments = toSegments([chunk(5, 2, 'invertido')], 20);

    expect(segments[0]?.end).toBeGreaterThan(5);
  });

  it('nunca emite un inicio negativo', () => {
    const segments = toSegments([chunk(-1, 2, 'negativo')], 4);

    expect(segments[0]?.start).toBe(0);
  });

  it('conserva unicode y emoji intactos', () => {
    const segments = toSegments([chunk(0, 1, 'niño 🎬 café')], 1);

    expect(segments[0]?.text).toBe('niño 🎬 café');
  });
});

describe('findOverlaps', () => {
  it('detecta segmentos solapados', () => {
    const overlapping = toSegments([chunk(0, 3, 'uno'), chunk(2, 4, 'dos')], 4);

    expect(findOverlaps(overlapping)).toHaveLength(1);
  });

  it('no marca segmentos consecutivos', () => {
    const clean = toSegments([chunk(0, 2, 'uno'), chunk(2, 4, 'dos')], 4);

    expect(findOverlaps(clean)).toHaveLength(0);
  });
});
