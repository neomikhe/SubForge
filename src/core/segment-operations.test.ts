import { describe, expect, it } from 'vitest';
import {
  findSegmentAt,
  mergeWithNext,
  nextSegmentId,
  shiftSegment,
  splitSegmentAt,
  updateSegmentText,
  updateSegmentTiming,
} from './segment-operations';
import type { Segment } from './types';

const make = (id: string, start: number, end: number, text: string): Segment => ({
  id,
  start,
  end,
  text,
});

const base = (): Segment[] => [
  make('segment-1', 0, 4, 'uno dos tres cuatro'),
  make('segment-2', 4, 8, 'cinco seis'),
];

describe('nextSegmentId', () => {
  it('continúa desde el identificador más alto', () => {
    expect(nextSegmentId(base())).toBe('segment-3');
  });

  it('no reutiliza un hueco intermedio', () => {
    const segments = [make('segment-1', 0, 1, 'a'), make('segment-9', 1, 2, 'b')];

    expect(nextSegmentId(segments)).toBe('segment-10');
  });

  it('empieza en uno con la lista vacía', () => {
    expect(nextSegmentId([])).toBe('segment-1');
  });

  it('ignora identificadores con otro formato', () => {
    expect(nextSegmentId([make('importado-7', 0, 1, 'a')])).toBe('segment-1');
  });
});

describe('updateSegmentText', () => {
  it('cambia solo el segmento indicado', () => {
    const updated = updateSegmentText(base(), 'segment-2', 'nuevo texto');

    expect(updated[1]?.text).toBe('nuevo texto');
    expect(updated[0]?.text).toBe('uno dos tres cuatro');
  });

  it('no altera la lista si el identificador no existe', () => {
    expect(updateSegmentText(base(), 'no-existe', 'x')).toEqual(base());
  });
});

describe('updateSegmentTiming', () => {
  it('aplica inicio y fin nuevos', () => {
    const updated = updateSegmentTiming(base(), 'segment-1', { start: 1, end: 3 });

    expect(updated[0]).toMatchObject({ start: 1, end: 3 });
  });

  it('impide un inicio negativo', () => {
    expect(updateSegmentTiming(base(), 'segment-1', { start: -5, end: 2 })[0]?.start).toBe(0);
  });

  it('impide que el fin quede antes del inicio', () => {
    const updated = updateSegmentTiming(base(), 'segment-1', { start: 5, end: 2 });

    expect(updated[0]?.end).toBeGreaterThan(updated[0]?.start ?? 0);
  });
});

describe('shiftSegment', () => {
  it('desplaza conservando la duración', () => {
    const shifted = shiftSegment(base(), 'segment-1', 0.1);

    expect(shifted[0]).toMatchObject({ start: 0.1, end: 4.1 });
  });

  it('desplaza hacia atrás', () => {
    const shifted = shiftSegment(base(), 'segment-2', -0.5);

    expect(shifted[1]).toMatchObject({ start: 3.5, end: 7.5 });
  });

  it('no cruza el inicio del media y mantiene la duración', () => {
    const shifted = shiftSegment(base(), 'segment-1', -10);

    expect(shifted[0]).toMatchObject({ start: 0, end: 4 });
  });
});

describe('splitSegmentAt', () => {
  it('parte en dos por el punto indicado', () => {
    const split = splitSegmentAt(base(), 'segment-1', 2);

    expect(split).toHaveLength(3);
    expect(split[0]).toMatchObject({ start: 0, end: 2 });
    expect(split[1]).toMatchObject({ start: 2, end: 4 });
  });

  it('reparte el texto por palabras según la proporción', () => {
    const split = splitSegmentAt(base(), 'segment-1', 2);

    expect(split[0]?.text).toBe('uno dos');
    expect(split[1]?.text).toBe('tres cuatro');
  });

  it('da un identificador nuevo al segundo trozo', () => {
    const split = splitSegmentAt(base(), 'segment-1', 2);

    expect(split[1]?.id).toBe('segment-3');
    expect(new Set(split.map((segment) => segment.id)).size).toBe(3);
  });

  it('conserva el resto de la lista intacto', () => {
    expect(splitSegmentAt(base(), 'segment-1', 2)[2]).toEqual(base()[1]);
  });

  it('no parte fuera de los límites del segmento', () => {
    expect(splitSegmentAt(base(), 'segment-1', 9)).toEqual(base());
    expect(splitSegmentAt(base(), 'segment-1', 0)).toEqual(base());
  });

  it('no parte pegado a un borde', () => {
    expect(splitSegmentAt(base(), 'segment-1', 0.01)).toEqual(base());
  });

  it('deja el texto en el primer trozo si hay una sola palabra', () => {
    const segments = [make('segment-1', 0, 4, 'palabra')];
    const split = splitSegmentAt(segments, 'segment-1', 2);

    expect(split[0]?.text).toBe('palabra');
    expect(split[1]?.text).toBe('');
  });

  it('no altera la lista si el identificador no existe', () => {
    expect(splitSegmentAt(base(), 'no-existe', 2)).toEqual(base());
  });
});

describe('mergeWithNext', () => {
  it('une el segmento con el siguiente', () => {
    const merged = mergeWithNext(base(), 'segment-1');

    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ start: 0, end: 8, text: 'uno dos tres cuatro cinco seis' });
  });

  it('no hace nada sobre el último segmento', () => {
    expect(mergeWithNext(base(), 'segment-2')).toEqual(base());
  });

  it('no deja espacios sobrantes al unir un texto vacío', () => {
    const segments = [make('segment-1', 0, 4, ''), make('segment-2', 4, 8, 'texto')];

    expect(mergeWithNext(segments, 'segment-1')[0]?.text).toBe('texto');
  });
});

describe('findSegmentAt', () => {
  it('encuentra el segmento que contiene el instante', () => {
    expect(findSegmentAt(base(), 5)?.id).toBe('segment-2');
  });

  it('incluye el inicio y excluye el final', () => {
    expect(findSegmentAt(base(), 4)?.id).toBe('segment-2');
    expect(findSegmentAt(base(), 8)).toBeNull();
  });

  it('devuelve null fuera de todo segmento', () => {
    expect(findSegmentAt(base(), 20)).toBeNull();
    expect(findSegmentAt([], 1)).toBeNull();
  });
});
