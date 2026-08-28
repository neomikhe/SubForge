import { TARGET_SAMPLE_RATE } from '../core/audio-slicing';

export type DecodedAudio = {
  samples: Float32Array;
  durationS: number;
};

const downmixToMono = (buffer: AudioBuffer): Float32Array => {
  const mono = new Float32Array(buffer.length);
  if (buffer.numberOfChannels === 1) {
    mono.set(buffer.getChannelData(0));
    return mono;
  }

  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  for (let index = 0; index < mono.length; index += 1) {
    mono[index] = ((left[index] ?? 0) + (right[index] ?? 0)) / 2;
  }
  return mono;
};

export const decodeToMono16k = async (file: File): Promise<DecodedAudio> => {
  const context = new AudioContext({ sampleRate: TARGET_SAMPLE_RATE });
  try {
    const decoded = await context.decodeAudioData(await file.arrayBuffer());
    return { samples: downmixToMono(decoded), durationS: decoded.duration };
  } finally {
    void context.close();
  }
};
