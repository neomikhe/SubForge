import {
  env,
  InterruptableStoppingCriteria,
  pipeline,
  type ProgressInfo,
} from '@huggingface/transformers';
import {
  planAudioSlices,
  SLICE_DURATION_S,
  SLICE_OVERLAP_S,
  TARGET_SAMPLE_RATE,
  type AudioSlice,
} from '../core/audio-slicing';
import { appendSlice, shiftSegments, toSegments, type TranscriptionChunk } from '../core/segments';
import type { Segment } from '../core/types';
import {
  WHISPER_MODELS,
  type WhisperBackend,
  type WhisperModelId,
  type TranscribeRequest,
  type WhisperRequest,
  type WhisperResponse,
} from '../core/whisper-protocol';

type WhisperWorkerScope = {
  postMessage(message: WhisperResponse): void;
  addEventListener(type: 'message', listener: (event: MessageEvent<WhisperRequest>) => void): void;
};

// Único punto de contacto con el scope del worker: el resto del archivo es código tipado normal
const scope = self as unknown as WhisperWorkerScope;

const onnxWasm = env.backends.onnx.wasm;
if (!onnxWasm) throw new Error('El runtime ONNX no expone configuración WASM.');

// transformers apunta el runtime ONNX a jsdelivr; al limpiarlo vuelve al binario que Vite sirve desde nuestro origen
onnxWasm.wasmPaths = undefined;
env.allowLocalModels = false;

const CHUNK_DURATION_S = 30;
const STRIDE_DURATION_S = 5;
const DTYPE_BY_BACKEND = { webgpu: 'fp32', wasm: 'q8' } as const;

const stopper = new InterruptableStoppingCriteria();

const detectBackend = (): WhisperBackend => ('gpu' in navigator ? 'webgpu' : 'wasm');

const reportProgress = (info: ProgressInfo): void => {
  if (info.status !== 'progress_total') return;
  scope.postMessage({ type: 'model-progress', progress: info.progress / 100 });
};

const loadTranscriber = (model: WhisperModelId, backend: WhisperBackend) =>
  pipeline('automatic-speech-recognition', WHISPER_MODELS[model], {
    device: backend,
    dtype: DTYPE_BY_BACKEND[backend],
    progress_callback: reportProgress,
  });

type Transcriber = Awaited<ReturnType<typeof loadTranscriber>>;

let loaded: { model: WhisperModelId; transcriber: Transcriber } | null = null;

const ensureTranscriber = async (model: WhisperModelId): Promise<Transcriber> => {
  if (loaded?.model === model) return loaded.transcriber;
  if (loaded) await loaded.transcriber.dispose();

  const backend = detectBackend();
  const transcriber = await loadTranscriber(model, backend);
  loaded = { model, transcriber };
  scope.postMessage({ type: 'model-ready', backend });
  return transcriber;
};

const transcribeSlice = async (
  transcriber: Transcriber,
  request: TranscribeRequest,
  slice: AudioSlice,
): Promise<Segment[]> => {
  const samples = request.samples.subarray(slice.sampleStart, slice.sampleEnd);
  const output = await transcriber(samples, {
    return_timestamps: true,
    chunk_length_s: CHUNK_DURATION_S,
    stride_length_s: STRIDE_DURATION_S,
    language: request.language,
    stopping_criteria: stopper,
  });

  const chunks: TranscriptionChunk[] = output.chunks ?? [];
  return shiftSegments(toSegments(chunks, samples.length / TARGET_SAMPLE_RATE), slice.startS);
};

const describeError = (error: unknown): string =>
  error instanceof Error ? error.message : 'Fallo desconocido en el motor de transcripción.';

const runTranscription = async (request: TranscribeRequest): Promise<void> => {
  stopper.reset();
  const transcriber = await ensureTranscriber(request.model);
  const slices = planAudioSlices(
    request.samples.length,
    TARGET_SAMPLE_RATE,
    SLICE_DURATION_S,
    SLICE_OVERLAP_S,
  );
  scope.postMessage({ type: 'transcribing', totalSlices: slices.length });

  const startedAt = performance.now();
  let accumulated: Segment[] = [];

  for (const slice of slices) {
    const produced = await transcribeSlice(transcriber, request, slice);
    if (stopper.interrupted) {
      scope.postMessage({ type: 'cancelled' });
      return;
    }

    const merged = appendSlice(accumulated, produced);
    scope.postMessage({
      type: 'slice-done',
      completedSlices: slice.index + 1,
      segments: merged.slice(accumulated.length),
    });
    accumulated = merged;
  }

  scope.postMessage({ type: 'result', elapsedMs: performance.now() - startedAt });
};

scope.addEventListener('message', (event) => {
  const request = event.data;
  if (request.type === 'cancel') {
    stopper.interrupt();
    return;
  }

  runTranscription(request).catch((error: unknown) => {
    scope.postMessage({ type: 'error', message: describeError(error) });
  });
});
