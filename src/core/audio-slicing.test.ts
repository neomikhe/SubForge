import { describe, expect, it } from 'vitest';
import { planAudioSlices } from './audio-slicing';

const RATE = 16_000;

describe('planAudioSlices', () => {
  it('devuelve una sola porción cuando el audio cabe entera', () => {
    const slices = planAudioSlices(RATE * 30, RATE, 300, 2);

    expect(slices).toEqual([{ index: 0, startS: 0, sampleStart: 0, sampleEnd: RATE * 30 }]);
  });

  it('no genera porciones sin audio', () => {
    expect(planAudioSlices(0, RATE, 300, 2)).toEqual([]);
    expect(planAudioSlices(-1, RATE, 300, 2)).toEqual([]);
  });

  it('aplica el solape entre porciones consecutivas', () => {
    const slices = planAudioSlices(RATE * 700, RATE, 300, 2);

    expect(slices[0]?.sampleEnd).toBe(RATE * 300);
    expect(slices[1]?.sampleStart).toBe(RATE * 298);
    expect(slices[1]?.startS).toBe(298);
  });

  it('cubre todo el audio y termina exactamente al final', () => {
    const total = RATE * 700;
    const slices = planAudioSlices(total, RATE, 300, 2);

    expect(slices[0]?.sampleStart).toBe(0);
    expect(slices.at(-1)?.sampleEnd).toBe(total);
  });

  it('no deja huecos entre porciones', () => {
    const slices = planAudioSlices(RATE * 1000, RATE, 300, 2);

    for (let index = 1; index < slices.length; index += 1) {
      const previous = slices[index - 1];
      const current = slices[index];
      expect(current?.sampleStart).toBeLessThan(previous?.sampleEnd ?? 0);
    }
  });

  it('numera las porciones de forma correlativa', () => {
    const slices = planAudioSlices(RATE * 1000, RATE, 300, 2);

    expect(slices.map((slice) => slice.index)).toEqual([0, 1, 2, 3]);
  });

  it('rechaza un solape mayor o igual que la porción', () => {
    expect(() => planAudioSlices(RATE * 600, RATE, 30, 30)).toThrow();
    expect(() => planAudioSlices(RATE * 600, RATE, 30, 45)).toThrow();
  });
});
