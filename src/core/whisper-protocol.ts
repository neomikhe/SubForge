import type { Segment } from './types';

export const WHISPER_MODELS = {
  tiny: 'onnx-community/whisper-tiny',
  base: 'onnx-community/whisper-base',
} as const;

export type WhisperModelId = keyof typeof WHISPER_MODELS;
export type WhisperBackend = 'webgpu' | 'wasm';
export type TranscriptionLanguage = 'spanish' | 'english';

export type WhisperRequest = {
  type: 'transcribe';
  samples: Float32Array;
  durationS: number;
  model: WhisperModelId;
  language: TranscriptionLanguage;
};

export type WhisperResponse =
  | { type: 'model-progress'; progress: number }
  | { type: 'model-ready'; backend: WhisperBackend }
  | { type: 'transcribing' }
  | { type: 'result'; segments: Segment[]; elapsedMs: number }
  | { type: 'error'; message: string };
