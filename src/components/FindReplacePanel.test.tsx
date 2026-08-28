import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { createProject } from '../core/project';
import type { Segment } from '../core/types';
import { useEditorStore } from '../store/editor-store';
import { FindReplacePanel } from './FindReplacePanel';

const store = () => useEditorStore.getState();

const segments: Segment[] = [
  { id: 'segment-1', start: 0, end: 2, text: 'La casa de la colina' },
  { id: 'segment-2', start: 2, end: 4, text: 'Otra CASA más' },
];

const seed = (): void => {
  store().openProject({
    ...createProject({
      id: 'p1',
      mediaName: 'clase.mp4',
      language: 'spanish',
      model: 'tiny',
      now: 1000,
    }),
    segments,
  });
};

beforeEach(() => {
  store().closeProject();
});

describe('FindReplacePanel', () => {
  it('no se muestra sin segmentos', () => {
    render(<FindReplacePanel />);

    expect(screen.queryByLabelText('Buscar')).toBeNull();
  });

  it('invita a escribir antes de buscar', () => {
    seed();
    render(<FindReplacePanel />);

    expect(screen.getByText('Escribe algo para buscar')).toBeInTheDocument();
  });

  it('cuenta las coincidencias ignorando mayúsculas por defecto', async () => {
    seed();
    render(<FindReplacePanel />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Buscar'), 'casa');

    expect(screen.getByText('2 coincidencias')).toBeInTheDocument();
  });

  it('respeta las mayúsculas cuando se pide', async () => {
    seed();
    render(<FindReplacePanel />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Buscar'), 'casa');
    await user.click(screen.getByLabelText('Distinguir mayúsculas'));

    expect(screen.getByText('1 coincidencias')).toBeInTheDocument();
  });

  it('mantiene el botón deshabilitado sin coincidencias', async () => {
    seed();
    render(<FindReplacePanel />);
    const user = userEvent.setup();

    const boton = screen.getByRole('button', { name: 'Reemplazar todo' });
    expect(boton).toBeDisabled();

    await user.type(screen.getByLabelText('Buscar'), 'inexistente');
    expect(boton).toBeDisabled();
  });

  it('reemplaza en todo el proyecto y deja una sola entrada de historial', async () => {
    seed();
    render(<FindReplacePanel />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Buscar'), 'casa');
    await user.type(screen.getByLabelText('Reemplazar por'), 'cabaña');
    await user.click(screen.getByRole('button', { name: 'Reemplazar todo' }));

    expect(store().history.present[0]?.text).toBe('La cabaña de la colina');
    expect(store().history.present[1]?.text).toBe('Otra cabaña más');
    expect(store().history.past).toHaveLength(1);
  });

  it('trata los caracteres especiales como texto literal', async () => {
    store().openProject({
      ...createProject({
        id: 'p2',
        mediaName: 'clase.mp4',
        language: 'spanish',
        model: 'tiny',
        now: 1000,
      }),
      segments: [{ id: 'segment-1', start: 0, end: 2, text: 'precio (oferta) final' }],
    });
    render(<FindReplacePanel />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Buscar'), '(oferta)');

    expect(screen.getByText('1 coincidencias')).toBeInTheDocument();
  });
});
