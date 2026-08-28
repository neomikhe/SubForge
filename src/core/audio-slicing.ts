export const TARGET_SAMPLE_RATE = 16_000;
export const SLICE_DURATION_S = 300;
export const SLICE_OVERLAP_S = 2;

export type AudioSlice = {
  index: number;
  startS: number;
  sampleStart: number;
  sampleEnd: number;
};

export const planAudioSlices = (
  totalSamples: number,
  sampleRate: number,
  sliceDurationS: number,
  overlapS: number,
): AudioSlice[] => {
  if (overlapS >= sliceDurationS) {
    throw new Error('El solape debe ser menor que la duración de la porción.');
  }
  if (totalSamples <= 0 || sampleRate <= 0) return [];

  const sliceSamples = Math.round(sliceDurationS * sampleRate);
  const step = sliceSamples - Math.round(overlapS * sampleRate);
  const slices: AudioSlice[] = [];

  for (let sampleStart = 0; sampleStart < totalSamples; sampleStart += step) {
    const sampleEnd = Math.min(sampleStart + sliceSamples, totalSamples);
    slices.push({
      index: slices.length,
      startS: sampleStart / sampleRate,
      sampleStart,
      sampleEnd,
    });
    if (sampleEnd === totalSamples) break;
  }

  return slices;
};
