import { describe, expect, it } from 'vitest';
import { toSafeFilename } from './filename';

describe('toSafeFilename', () => {
  it('añade la extensión al nombre', () => {
    expect(toSafeFilename('clase de historia', 'srt')).toBe('clase de historia.srt');
  });

  it('quita los caracteres que rompen un nombre de archivo', () => {
    expect(toSafeFilename('a/b\\c:d*e?f"g<h>i|j', 'vtt')).toBe('abcdefghij.vtt');
  });

  it('conserva espacios y guiones', () => {
    expect(toSafeFilename('clase-de-historia final', 'srt')).toBe('clase-de-historia final.srt');
  });

  it('colapsa espacios repetidos', () => {
    expect(toSafeFilename('clase    de   historia', 'srt')).toBe('clase de historia.srt');
  });

  it('elimina caracteres de control', () => {
    expect(toSafeFilename('clase\u0000de\u001Fhistoria', 'srt')).toBe('clasedehistoria.srt');
  });

  it('no deja el archivo oculto por puntos iniciales', () => {
    expect(toSafeFilename('...clase', 'srt')).toBe('clase.srt');
  });

  it('recurre a un nombre por defecto si no queda nada', () => {
    expect(toSafeFilename('', 'srt')).toBe('subtitulos.srt');
    expect(toSafeFilename('///', 'srt')).toBe('subtitulos.srt');
    expect(toSafeFilename('   ', 'vtt')).toBe('subtitulos.vtt');
  });

  it('recorta los nombres desproporcionados', () => {
    expect(toSafeFilename('a'.repeat(200), 'srt')).toBe(`${'a'.repeat(80)}.srt`);
  });

  it('conserva acentos y emoji', () => {
    expect(toSafeFilename('clase año 🎬', 'srt')).toBe('clase año 🎬.srt');
  });
});
