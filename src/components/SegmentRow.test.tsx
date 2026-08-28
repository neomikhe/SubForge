import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Segment } from '../core/types';
import { SegmentRow } from './SegmentRow';

const segment: Segment = { id: 'segment-1', start: 3.48, end: 7.2, text: 'Texto original' };

const setup = (overrides: Partial<Parameters<typeof SegmentRow>[0]> = {}) => {
  const handlers = {
    onSeek: vi.fn(),
    onTextChange: vi.fn(),
    onTimingChange: vi.fn(),
    onSplit: vi.fn(),
    onMerge: vi.fn(),
    onSelect: vi.fn(),
  };

  render(
    <SegmentRow
      segment={segment}
      isActive={false}
      isOverlapping={false}
      {...handlers}
      {...overrides}
    />,
  );

  return { user: userEvent.setup(), ...handlers };
};

describe('SegmentRow', () => {
  it('muestra el texto y los timecodes del segmento', () => {
    setup();

    expect(screen.getByLabelText('Texto de segment-1')).toHaveValue('Texto original');
    expect(screen.getByLabelText('Inicio de segment-1')).toHaveValue('0:03.48');
    expect(screen.getByLabelText('Fin de segment-1')).toHaveValue('0:07.20');
  });

  it('no avisa del cambio mientras se escribe', async () => {
    const { user, onTextChange } = setup();

    await user.type(screen.getByLabelText('Texto de segment-1'), ' más');

    expect(onTextChange).not.toHaveBeenCalled();
  });

  it('confirma el texto al perder el foco', async () => {
    const { user, onTextChange } = setup();

    await user.type(screen.getByLabelText('Texto de segment-1'), ' corregido');
    await user.tab();

    expect(onTextChange).toHaveBeenCalledWith('segment-1', 'Texto original corregido');
  });

  it('acepta un timecode válido', async () => {
    const { user, onTimingChange } = setup();
    const campo = screen.getByLabelText('Fin de segment-1');

    await user.clear(campo);
    await user.type(campo, '0:09.50');
    await user.tab();

    expect(onTimingChange).toHaveBeenCalledWith('segment-1', { start: 3.48, end: 9.5 });
  });

  it('revierte un timecode ilegible sin tocar el modelo', async () => {
    const { user, onTimingChange } = setup();
    const campo = screen.getByLabelText('Fin de segment-1');

    await user.clear(campo);
    await user.type(campo, 'basura');
    await user.tab();

    expect(onTimingChange).not.toHaveBeenCalled();
    expect(campo).toHaveValue('0:07.20');
  });

  it('salta al inicio del segmento al pulsar su timecode', async () => {
    const { user, onSeek } = setup();

    await user.click(screen.getByRole('button', { name: /0:03.48/ }));

    expect(onSeek).toHaveBeenCalledWith(3.48);
  });

  it('ofrece dividir y unir', async () => {
    const { user, onSplit, onMerge } = setup();

    await user.click(screen.getByRole('button', { name: 'Dividir aquí' }));
    await user.click(screen.getByRole('button', { name: 'Unir con el siguiente' }));

    expect(onSplit).toHaveBeenCalledWith('segment-1');
    expect(onMerge).toHaveBeenCalledWith('segment-1');
  });

  it('avisa cuando el segmento se solapa con el siguiente', () => {
    setup({ isOverlapping: true });

    expect(screen.getByText('Se solapa con el siguiente')).toBeDefined();
  });

  it('no muestra el aviso cuando no hay solape', () => {
    setup();

    expect(screen.queryByText('Se solapa con el siguiente')).toBeNull();
  });
});
