import { describe, expect, it } from 'vitest';
import {
  appendSlice,
  findOverlaps,
  shiftSegments,
  toSegments,
  type TranscriptionChunk,
} from './segments';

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

describe('shiftSegments', () => {
  it('desplaza inicio y fin por el offset de la porción', () => {
    const shifted = shiftSegments(toSegments([chunk(0, 2, 'uno')], 2), 298);

    expect(shifted[0]?.start).toBe(298);
    expect(shifted[0]?.end).toBe(300);
  });

  it('no altera el texto ni el id', () => {
    const original = toSegments([chunk(0, 2, 'texto')], 2);
    const shifted = shiftSegments(original, 10);

    expect(shifted[0]?.text).toBe('texto');
    expect(shifted[0]?.id).toBe(original[0]?.id);
  });
});

describe('appendSlice', () => {
  it('acepta todos los segmentos cuando no hay nada previo', () => {
    const merged = appendSlice([], toSegments([chunk(0, 2, 'uno'), chunk(2, 4, 'dos')], 4));

    expect(merged).toHaveLength(2);
    expect(merged.map((segment) => segment.id)).toEqual(['segment-1', 'segment-2']);
  });

  it('descarta los segmentos duplicados de la zona de solape', () => {
    const existing = toSegments([chunk(0, 10, 'previo')], 10);
    const incoming = toSegments([chunk(8, 10, 'previo'), chunk(10, 14, 'nuevo')], 14);
    const merged = appendSlice(existing, incoming);

    expect(merged).toHaveLength(2);
    expect(merged[1]?.text).toBe('nuevo');
  });

  it('conserva un segmento que cruza el límite si su centro es posterior', () => {
    const existing = toSegments([chunk(0, 10, 'previo')], 10);
    const incoming = toSegments([chunk(9, 13, 'a caballo')], 13);

    expect(appendSlice(existing, incoming)).toHaveLength(2);
  });

  it('continúa la numeración sin tocar los ids existentes', () => {
    const existing = toSegments([chunk(0, 4, 'uno'), chunk(4, 8, 'dos')], 8);
    const merged = appendSlice(existing, toSegments([chunk(8, 12, 'tres')], 12));

    expect(merged.map((segment) => segment.id)).toEqual(['segment-1', 'segment-2', 'segment-3']);
  });

  it('no rompe cuando la porción no aporta nada nuevo', () => {
    const existing = toSegments([chunk(0, 10, 'previo')], 10);

    expect(appendSlice(existing, [])).toEqual(existing);
  });
});

describe('appendSlice · unión sin solapes', () => {
  const previous = toSegments([chunk(0, 10, 'previo')], 10);

  it('recorta el inicio del segmento que cruza el límite', () => {
    const merged = appendSlice(previous, toSegments([chunk(9, 13, 'a caballo')], 13));

    expect(merged[1]?.start).toBe(10);
    expect(merged[1]?.end).toBe(13);
  });

  it('no deja ningún solape tras unir dos porciones', () => {
    const incoming = toSegments([chunk(9, 13, 'a caballo'), chunk(13, 16, 'siguiente')], 16);

    expect(findOverlaps(appendSlice(previous, incoming))).toHaveLength(0);
  });

  it('mantiene la lista ordenada por inicio', () => {
    const merged = appendSlice(previous, toSegments([chunk(9, 13, 'a caballo')], 13));
    const starts = merged.map((segment) => segment.start);

    expect(starts).toEqual([...starts].sort((left, right) => left - right));
  });

  it('no toca los segmentos que empiezan después del límite', () => {
    const merged = appendSlice(previous, toSegments([chunk(12, 15, 'lejano')], 15));

    expect(merged[1]?.start).toBe(12);
  });
});
