import { describe, expect, it } from 'vitest';
import { countMatches, replaceAll } from './find-replace';
import type { Segment } from './types';

const make = (id: string, text: string): Segment => ({ id, start: 0, end: 1, text });

const base = (): Segment[] => [
  make('segment-1', 'La casa de la colina'),
  make('segment-2', 'Otra CASA más'),
  make('segment-3', 'Sin coincidencias'),
];

const sensible = { caseSensitive: true };
const insensible = { caseSensitive: false };

describe('countMatches', () => {
  it('cuenta respetando mayúsculas', () => {
    expect(countMatches(base(), 'casa', sensible)).toBe(1);
  });

  it('cuenta ignorando mayúsculas', () => {
    expect(countMatches(base(), 'casa', insensible)).toBe(2);
  });

  it('cuenta varias coincidencias dentro del mismo segmento', () => {
    expect(countMatches([make('segment-1', 'la la la')], 'la', sensible)).toBe(3);
  });

  it('devuelve cero con una búsqueda vacía', () => {
    expect(countMatches(base(), '', insensible)).toBe(0);
  });

  it('trata los caracteres especiales como texto literal', () => {
    const segments = [make('segment-1', 'coste: 10€ (oferta)')];

    expect(countMatches(segments, '(oferta)', sensible)).toBe(1);
    expect(countMatches(segments, '.*', sensible)).toBe(0);
  });

  it('distingue acentos', () => {
    const segments = [make('segment-1', 'camión y camion')];

    expect(countMatches(segments, 'camión', insensible)).toBe(1);
  });
});

describe('replaceAll', () => {
  it('reemplaza respetando mayúsculas', () => {
    const updated = replaceAll(base(), 'casa', 'cabaña', sensible);

    expect(updated[0]?.text).toBe('La cabaña de la colina');
    expect(updated[1]?.text).toBe('Otra CASA más');
  });

  it('reemplaza ignorando mayúsculas', () => {
    const updated = replaceAll(base(), 'casa', 'cabaña', insensible);

    expect(updated[1]?.text).toBe('Otra cabaña más');
  });

  it('devuelve la misma referencia cuando no hay coincidencias', () => {
    const segments = base();

    expect(replaceAll(segments, 'inexistente', 'x', insensible)).toBe(segments);
    expect(replaceAll(segments, '', 'x', insensible)).toBe(segments);
  });

  it('no toca los segmentos sin coincidencia', () => {
    const segments = base();
    const updated = replaceAll(segments, 'casa', 'cabaña', sensible);

    expect(updated[2]).toBe(segments[2]);
  });

  it('no altera tiempos ni identificadores', () => {
    const updated = replaceAll(base(), 'casa', 'cabaña', sensible);

    expect(updated[0]).toMatchObject({ id: 'segment-1', start: 0, end: 1 });
  });

  it('permite borrar texto con un reemplazo vacío', () => {
    expect(replaceAll([make('segment-1', 'eh, hola eh')], 'eh ', '', sensible)[0]?.text).toBe(
      'eh, hola eh',
    );
    expect(replaceAll([make('segment-1', 'eh hola')], 'eh ', '', sensible)[0]?.text).toBe('hola');
  });

  it('trata el reemplazo como texto literal, sin patrones', () => {
    const updated = replaceAll([make('segment-1', 'hola mundo')], 'mundo', '$& $1', sensible);

    expect(updated[0]?.text).toBe('hola $& $1');
  });

  it('reemplaza caracteres especiales sin interpretarlos', () => {
    const updated = replaceAll(
      [make('segment-1', 'precio (oferta)')],
      '(oferta)',
      'final',
      sensible,
    );

    expect(updated[0]?.text).toBe('precio final');
  });
});
