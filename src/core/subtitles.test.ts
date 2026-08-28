import { describe, expect, it } from 'vitest';
import {
  parseSubtitles,
  parseTimecode,
  serializeSegments,
  toSrtTimecode,
  toVttTimecode,
} from './subtitles';
import type { Segment } from './types';

const segment = (start: number, end: number, text: string, id = 'segment-1'): Segment => ({
  id,
  start,
  end,
  text,
});

describe('toSrtTimecode / toVttTimecode', () => {
  it('usa coma en SRT y punto en VTT', () => {
    expect(toSrtTimecode(3.48)).toBe('00:00:03,480');
    expect(toVttTimecode(3.48)).toBe('00:00:03.480');
  });

  it('rellena horas, minutos y milisegundos', () => {
    expect(toSrtTimecode(3661.5)).toBe('01:01:01,500');
  });

  it('trata valores inválidos como cero', () => {
    expect(toSrtTimecode(-5)).toBe('00:00:00,000');
    expect(toSrtTimecode(Number.NaN)).toBe('00:00:00,000');
  });
});

describe('parseTimecode', () => {
  it('acepta los dos separadores de milisegundos', () => {
    expect(parseTimecode('00:00:03,480')).toBeCloseTo(3.48);
    expect(parseTimecode('00:00:03.480')).toBeCloseTo(3.48);
  });

  it('acepta timecodes sin horas', () => {
    expect(parseTimecode('01:30.500')).toBeCloseTo(90.5);
  });

  it('rellena fracciones cortas a la derecha', () => {
    expect(parseTimecode('00:00:01.5')).toBeCloseTo(1.5);
  });

  it('devuelve null ante basura', () => {
    expect(parseTimecode('no es un tiempo')).toBeNull();
    expect(parseTimecode('')).toBeNull();
    expect(parseTimecode('00:00:03')).toBeNull();
  });
});

describe('serializeSegments', () => {
  const segments = [segment(0, 2.5, 'Primera línea'), segment(2.5, 5, 'Segunda', 'segment-2')];

  it('genera SRT con índices y separación de cues', () => {
    expect(serializeSegments(segments, 'srt')).toBe(
      '1\n00:00:00,000 --> 00:00:02,500\nPrimera línea\n\n' +
        '2\n00:00:02,500 --> 00:00:05,000\nSegunda\n',
    );
  });

  it('genera VTT con cabecera y sin índices', () => {
    expect(serializeSegments(segments, 'vtt')).toBe(
      'WEBVTT\n\n00:00:00,000 --> 00:00:02,500\nPrimera línea\n\n00:00:02,500 --> 00:00:05,000\nSegunda\n'
        .split(',')
        .join('.'),
    );
  });

  it('gestiona la lista vacía en ambos formatos', () => {
    expect(serializeSegments([], 'srt')).toBe('');
    expect(serializeSegments([], 'vtt')).toBe('WEBVTT\n');
  });

  it('conserva el texto multilínea', () => {
    const output = serializeSegments([segment(0, 1, 'línea uno\nlínea dos')], 'srt');

    expect(output).toContain('línea uno\nlínea dos');
  });
});

describe('parseSubtitles', () => {
  it('hace ida y vuelta con SRT', () => {
    const original = [segment(0, 2.5, 'Uno'), segment(2.5, 5, 'Dos', 'segment-2')];

    expect(parseSubtitles(serializeSegments(original, 'srt'))).toEqual(original);
  });

  it('hace ida y vuelta con VTT', () => {
    const original = [segment(0, 2.5, 'Uno'), segment(2.5, 5, 'Dos', 'segment-2')];

    expect(parseSubtitles(serializeSegments(original, 'vtt'))).toEqual(original);
  });

  it('acepta finales de línea CRLF', () => {
    const source = '1\r\n00:00:00,000 --> 00:00:02,000\r\nHola\r\n\r\n';

    expect(parseSubtitles(source)).toEqual([segment(0, 2, 'Hola')]);
  });

  it('ignora la marca de orden de bytes inicial', () => {
    const source = '﻿1\n00:00:00,000 --> 00:00:02,000\nHola\n';

    expect(parseSubtitles(source)).toHaveLength(1);
  });

  it('acepta cues sin índice', () => {
    expect(parseSubtitles('00:00:00,000 --> 00:00:02,000\nSin índice')).toEqual([
      segment(0, 2, 'Sin índice'),
    ]);
  });

  it('conserva el texto multilínea de un cue', () => {
    const source = '1\n00:00:00,000 --> 00:00:02,000\nlínea uno\nlínea dos';

    expect(parseSubtitles(source)[0]?.text).toBe('línea uno\nlínea dos');
  });

  it('descarta cues rotos y conserva los válidos', () => {
    const source = [
      '1\n00:00:00,000 --> 00:00:02,000\nVálido',
      '2\nesto no es un timecode\nTexto huérfano',
      '3\n00:00:04,000 --> 00:00:06,000\nTambién válido',
    ].join('\n\n');

    const parsed = parseSubtitles(source);

    expect(parsed).toHaveLength(2);
    expect(parsed.map((cue) => cue.text)).toEqual(['Válido', 'También válido']);
  });

  it('descarta cues sin texto', () => {
    expect(parseSubtitles('1\n00:00:00,000 --> 00:00:02,000\n')).toEqual([]);
  });

  it('corrige un cue con tiempos invertidos', () => {
    const parsed = parseSubtitles('1\n00:00:05,000 --> 00:00:02,000\nInvertido');

    expect(parsed[0]?.end).toBeGreaterThan(parsed[0]?.start ?? 0);
  });

  it('salta los bloques NOTE y STYLE de VTT', () => {
    const source = [
      'WEBVTT',
      'NOTE esto es un comentario',
      'STYLE\n::cue { color: red }',
      '00:00:00.000 --> 00:00:02.000\nTexto real',
    ].join('\n\n');

    expect(parseSubtitles(source)).toEqual([segment(0, 2, 'Texto real')]);
  });

  it('tolera líneas en blanco de más entre cues', () => {
    const source =
      '1\n00:00:00,000 --> 00:00:01,000\nUno\n\n\n\n2\n00:00:01,000 --> 00:00:02,000\nDos';

    expect(parseSubtitles(source)).toHaveLength(2);
  });

  it('devuelve una lista vacía ante entrada vacía o basura', () => {
    expect(parseSubtitles('')).toEqual([]);
    expect(parseSubtitles('   \n\n  ')).toEqual([]);
    expect(parseSubtitles('esto no es un subtítulo')).toEqual([]);
  });

  it('renumera los cues de forma correlativa aunque el origen no lo esté', () => {
    const source =
      '7\n00:00:00,000 --> 00:00:01,000\nUno\n\n99\n00:00:01,000 --> 00:00:02,000\nDos';

    expect(parseSubtitles(source).map((cue) => cue.id)).toEqual(['segment-1', 'segment-2']);
  });

  it('trata el marcado del texto como texto literal', () => {
    const hostile = '1\n00:00:00,000 --> 00:00:02,000\n<script>alert(1)</script>';

    expect(parseSubtitles(hostile)[0]?.text).toBe('<script>alert(1)</script>');
  });

  it('procesa un archivo grande sin degradarse', () => {
    const cues = Array.from(
      { length: 10_000 },
      (_, index) =>
        `${(index + 1).toString()}\n${toSrtTimecode(index)} --> ${toSrtTimecode(index + 0.9)}\nCue ${(index + 1).toString()}`,
    ).join('\n\n');

    const startedAt = performance.now();
    const parsed = parseSubtitles(cues);

    expect(parsed).toHaveLength(10_000);
    expect(performance.now() - startedAt).toBeLessThan(2000);
  });

  it('resiste una línea de texto desproporcionada', () => {
    const huge = 'a'.repeat(500_000);
    const parsed = parseSubtitles(`1\n00:00:00,000 --> 00:00:02,000\n${huge}`);

    expect(parsed[0]?.text).toHaveLength(500_000);
  });
});
