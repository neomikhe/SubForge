import { beforeEach, describe, expect, it } from 'vitest';
import { createProject } from '../core/project';
import type { Segment } from '../core/types';
import { useEditorStore } from './editor-store';

const store = () => useEditorStore.getState();
const segments = (): Segment[] => store().history.present;

const make = (id: string, start: number, end: number, text: string): Segment => ({
  id,
  start,
  end,
  text,
});

const twoSegments = (): Segment[] => [
  make('segment-1', 0, 4, 'uno dos tres cuatro'),
  make('segment-2', 4, 8, 'cinco seis'),
];

const project = (): ReturnType<typeof createProject> =>
  createProject({
    id: 'p1',
    mediaName: 'clase.mp4',
    language: 'spanish',
    model: 'tiny',
    now: 1000,
  });

beforeEach(() => {
  store().closeProject();
});

describe('carga de proyectos', () => {
  it('startProject deja el proyecto abierto y la lista vacía', () => {
    store().startProject(project());

    expect(store().project?.id).toBe('p1');
    expect(segments()).toEqual([]);
  });

  it('openProject recupera los segmentos guardados', () => {
    store().openProject({ ...project(), segments: twoSegments() });

    expect(segments()).toHaveLength(2);
  });

  it('closeProject limpia proyecto, segmentos y selección', () => {
    store().openProject({ ...project(), segments: twoSegments() });
    store().selectSegment('segment-1');
    store().setActiveSegment('segment-1');
    store().closeProject();

    expect(store().project).toBeNull();
    expect(segments()).toEqual([]);
    expect(store().selectedSegmentId).toBeNull();
    expect(store().activeSegmentId).toBeNull();
  });

  it('abrir un proyecto descarta el historial del anterior', () => {
    store().openProject({ ...project(), segments: twoSegments() });
    store().editText('segment-1', 'cambiado');
    store().openProject({ ...project(), id: 'p2', segments: twoSegments() });

    expect(store().history.past).toEqual([]);
  });
});

describe('llegada de segmentos desde el worker', () => {
  it('appendSegments acumula sin crear historial', () => {
    store().startProject(project());
    store().appendSegments([make('segment-1', 0, 4, 'uno')]);
    store().appendSegments([make('segment-2', 4, 8, 'dos')]);

    expect(segments()).toHaveLength(2);
    expect(store().history.past).toEqual([]);
  });

  it('no se puede deshacer una transcripción en curso', () => {
    store().startProject(project());
    store().appendSegments(twoSegments());
    store().undo();

    expect(segments()).toHaveLength(2);
  });
});

describe('ediciones e historial', () => {
  beforeEach(() => {
    store().openProject({ ...project(), segments: twoSegments() });
  });

  it('editar texto crea una entrada que se puede deshacer', () => {
    store().editText('segment-1', 'corregido');
    expect(segments()[0]?.text).toBe('corregido');

    store().undo();
    expect(segments()[0]?.text).toBe('uno dos tres cuatro');
  });

  it('rehacer devuelve la edición', () => {
    store().editText('segment-1', 'corregido');
    store().undo();
    store().redo();

    expect(segments()[0]?.text).toBe('corregido');
  });

  it('dividir y unir pasan por el historial', () => {
    store().split('segment-1', 2);
    expect(segments()).toHaveLength(3);

    store().undo();
    expect(segments()).toHaveLength(2);

    store().merge('segment-1');
    expect(segments()).toHaveLength(1);
  });

  it('desplazar conserva la duración', () => {
    store().nudge('segment-1', 0.1);

    expect(segments()[0]).toMatchObject({ start: 0.1, end: 4.1 });
  });

  it('editar tiempos respeta los límites', () => {
    store().editTiming('segment-1', { start: -3, end: -1 });

    expect(segments()[0]?.start).toBe(0);
    expect(segments()[0]?.end).toBeGreaterThan(0);
  });

  it('una operación sin efecto no ensucia el historial', () => {
    store().merge('segment-2');
    store().split('segment-1', 99);
    store().editText('no-existe', 'x');

    expect(store().history.past).toEqual([]);
    expect(segments()).toHaveLength(2);
  });

  it('reemplazar en todo el proyecto es una sola entrada de historial', () => {
    store().replaceEverywhere('cuatro', 'CUATRO', { caseSensitive: true });

    expect(segments()[0]?.text).toBe('uno dos tres CUATRO');
    expect(store().history.past).toHaveLength(1);

    store().undo();
    expect(segments()[0]?.text).toBe('uno dos tres cuatro');
  });

  it('un reemplazo sin coincidencias no crea historial', () => {
    store().replaceEverywhere('inexistente', 'x', { caseSensitive: false });

    expect(store().history.past).toEqual([]);
  });

  it('editar tras deshacer descarta el futuro', () => {
    store().editText('segment-1', 'primero');
    store().undo();
    store().editText('segment-1', 'segundo');

    expect(store().history.future).toEqual([]);
    expect(segments()[0]?.text).toBe('segundo');
  });
});

describe('selección y segmento activo', () => {
  it('guarda el segmento seleccionado y el activo por separado', () => {
    store().openProject({ ...project(), segments: twoSegments() });
    store().selectSegment('segment-1');
    store().setActiveSegment('segment-2');

    expect(store().selectedSegmentId).toBe('segment-1');
    expect(store().activeSegmentId).toBe('segment-2');
  });

  it('acepta limpiar ambos', () => {
    store().setActiveSegment('segment-1');
    store().setActiveSegment(null);

    expect(store().activeSegmentId).toBeNull();
  });
});
