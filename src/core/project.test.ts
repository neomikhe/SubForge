import { describe, expect, it } from 'vitest';
import {
  createProject,
  deriveProjectName,
  sortByRecent,
  summarize,
  withSegments,
  type Project,
  type ProjectSummary,
} from './project';
import type { Segment } from './types';

const base = (): Project =>
  createProject({
    id: 'p1',
    mediaName: 'clase-de-historia.mp4',
    language: 'spanish',
    model: 'tiny',
    now: 1000,
  });

const segment = (id: string): Segment => ({ id, start: 0, end: 1, text: 'hola' });

describe('deriveProjectName', () => {
  it('quita la extensión del archivo', () => {
    expect(deriveProjectName('clase-de-historia.mp4')).toBe('clase-de-historia');
  });

  it('conserva los puntos intermedios', () => {
    expect(deriveProjectName('clase.2026.final.mp4')).toBe('clase.2026.final');
  });

  it('acepta nombres sin extensión', () => {
    expect(deriveProjectName('entrevista')).toBe('entrevista');
  });

  it('cae en un nombre por defecto si queda vacío', () => {
    expect(deriveProjectName('.mp4')).toBe('Proyecto sin título');
    expect(deriveProjectName('')).toBe('Proyecto sin título');
  });
});

describe('createProject', () => {
  it('nace vacío y con las dos marcas de tiempo iguales', () => {
    const project = base();

    expect(project.segments).toEqual([]);
    expect(project.createdAt).toBe(1000);
    expect(project.updatedAt).toBe(1000);
  });

  it('conserva el archivo, el idioma y el modelo elegidos', () => {
    expect(base()).toMatchObject({
      mediaName: 'clase-de-historia.mp4',
      language: 'spanish',
      model: 'tiny',
    });
  });
});

describe('withSegments', () => {
  it('sustituye los segmentos y actualiza la fecha', () => {
    const updated = withSegments(base(), [segment('segment-1')], 2000);

    expect(updated.segments).toHaveLength(1);
    expect(updated.updatedAt).toBe(2000);
  });

  it('no toca la fecha de creación ni el identificador', () => {
    const updated = withSegments(base(), [], 2000);

    expect(updated.createdAt).toBe(1000);
    expect(updated.id).toBe('p1');
  });
});

describe('summarize', () => {
  it('cuenta los segmentos y omite su contenido', () => {
    const summary = summarize(withSegments(base(), [segment('a'), segment('b')], 2000));

    expect(summary.segmentCount).toBe(2);
    expect(summary).not.toHaveProperty('segments');
  });

  it('deriva la duración del final del último segmento', () => {
    const largo = { id: 'z', start: 8, end: 12.5, text: 'fin' };
    const summary = summarize(withSegments(base(), [segment('a'), largo], 2000));

    expect(summary.durationS).toBe(12.5);
  });

  it('devuelve duración cero sin segmentos', () => {
    expect(summarize(base()).durationS).toBe(0);
  });
});

describe('sortByRecent', () => {
  const summary = (id: string, updatedAt: number): ProjectSummary => ({
    id,
    name: id,
    mediaName: `${id}.mp4`,
    durationS: 10,
    segmentCount: 1,
    updatedAt,
  });

  it('ordena del más reciente al más antiguo', () => {
    const sorted = sortByRecent([summary('a', 1), summary('b', 3), summary('c', 2)]);

    expect(sorted.map((item) => item.id)).toEqual(['b', 'c', 'a']);
  });

  it('no altera la lista original', () => {
    const original = [summary('a', 1), summary('b', 3)];
    sortByRecent(original);

    expect(original.map((item) => item.id)).toEqual(['a', 'b']);
  });
});
