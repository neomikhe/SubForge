import { env, pipeline, type ProgressInfo } from '@huggingface/transformers';
import { toSegments, type TranscriptionChunk } from '../core/segments';
import {
  WHISPER_MODELS,
  type WhisperBackend,
  type WhisperModelId,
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

const describeError = (error: unknown): string =>
  error instanceof Error ? error.message : 'Fallo desconocido en el motor de transcripción.';

const runTranscription = async (request: WhisperRequest): Promise<void> => {
  const transcriber = await ensureTranscriber(request.model);
  scope.postMessage({ type: 'transcribing' });

  const startedAt = performance.now();
  const output = await transcriber(request.samples, {
    return_timestamps: true,
    chunk_length_s: CHUNK_DURATION_S,
    stride_length_s: STRIDE_DURATION_S,
    language: request.language,
  });

  const chunks: TranscriptionChunk[] = output.chunks ?? [];
  scope.postMessage({
    type: 'result',
    segments: toSegments(chunks, request.durationS),
    elapsedMs: performance.now() - startedAt,
  });
};

scope.addEventListener('message', (event) => {
  runTranscription(event.data).catch((error: unknown) => {
    scope.postMessage({ type: 'error', message: describeError(error) });
  });
});
