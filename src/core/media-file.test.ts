import { describe, expect, it } from 'vitest';
import { checkMediaFile } from './media-file';

const file = (
  name: string,
  type: string,
  size = 1024,
): { name: string; type: string; size: number } => ({
  name,
  type,
  size,
});

describe('checkMediaFile', () => {
  it('acepta por tipo MIME de audio o video', () => {
    expect(checkMediaFile(file('clase.mp4', 'video/mp4')).accepted).toBe(true);
    expect(checkMediaFile(file('voz.mp3', 'audio/mpeg')).accepted).toBe(true);
  });

  it('acepta por extensión cuando el navegador no informa del tipo', () => {
    expect(checkMediaFile(file('entrevista.mkv', '')).accepted).toBe(true);
    expect(checkMediaFile(file('podcast.opus', '')).accepted).toBe(true);
  });

  it('ignora mayúsculas en la extensión', () => {
    expect(checkMediaFile(file('CLASE.MOV', '')).accepted).toBe(true);
  });

  it('acepta nombres con varios puntos', () => {
    expect(checkMediaFile(file('clase.2026.final.mp4', '')).accepted).toBe(true);
  });

  it('rechaza un archivo vacío antes que nada', () => {
    expect(checkMediaFile(file('clase.mp4', 'video/mp4', 0))).toEqual({
      accepted: false,
      reason: 'empty',
    });
  });

  it('rechaza formatos que no son media', () => {
    expect(checkMediaFile(file('notas.txt', 'text/plain'))).toEqual({
      accepted: false,
      reason: 'unsupported-format',
    });
    expect(checkMediaFile(file('documento.pdf', 'application/pdf')).accepted).toBe(false);
  });

  it('rechaza nombres sin extensión y sin tipo', () => {
    expect(checkMediaFile(file('archivo', '')).accepted).toBe(false);
  });

  it('no confunde una extensión parcial', () => {
    expect(checkMediaFile(file('cancion.mp3.bak', '')).accepted).toBe(false);
  });
});
