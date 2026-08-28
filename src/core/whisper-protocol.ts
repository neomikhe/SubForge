import type { Segment } from './types';

export const WHISPER_MODELS = {
  tiny: 'onnx-community/whisper-tiny',
  base: 'onnx-community/whisper-base',
  small: 'onnx-community/whisper-small',
} as const;

export type WhisperModelId = keyof typeof WHISPER_MODELS;
export type WhisperBackend = 'webgpu' | 'wasm';
export type TranscriptionLanguage = 'spanish' | 'english';

export type TranscribeRequest = {
  type: 'transcribe';
  samples: Float32Array;
  durationS: number;
  model: WhisperModelId;
  language: TranscriptionLanguage;
};

export type WhisperRequest = TranscribeRequest | { type: 'cancel' };

export type WhisperResponse =
  | { type: 'model-progress'; progress: number }
  | { type: 'model-ready'; backend: WhisperBackend }
  | { type: 'transcribing'; totalSlices: number }
  | { type: 'slice-done'; completedSlices: number; segments: Segment[] }
  | { type: 'result'; elapsedMs: number }
  | { type: 'cancelled' }
  | { type: 'error'; message: string };
