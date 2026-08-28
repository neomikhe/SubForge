import { useCallback, useEffect, useReducer, useRef } from 'react';
import { checkMediaFile, type MediaRejection } from '../core/media-file';
import type {
  TranscriptionLanguage,
  WhisperBackend,
  WhisperModelId,
  WhisperRequest,
  WhisperResponse,
} from '../core/whisper-protocol';
import { useEditorStore } from '../store/editor-store';
import { decodeToMono16k } from './decode-audio';

export type TranscriptionPhase =
  'idle' | 'decoding' | 'loading-model' | 'transcribing' | 'done' | 'cancelled' | 'error';

export type TranscriptionState = {
  phase: TranscriptionPhase;
  modelProgress: number;
  completedSlices: number;
  totalSlices: number;
  backend: WhisperBackend | null;
  elapsedMs: number | null;
  error: string | null;
};

type Action =
  | { type: 'decode' }
  | { type: 'fail'; message: string }
  | { type: 'worker'; response: WhisperResponse };

const REJECTION_MESSAGE: Record<MediaRejection, string> = {
  empty: 'Ese archivo está vacío.',
  'unsupported-format': 'Formato no soportado. Prueba con MP4, MOV, WebM, MP3, WAV o M4A.',
};

const INITIAL_STATE: TranscriptionState = {
  phase: 'idle',
  modelProgress: 0,
  completedSlices: 0,
  totalSlices: 0,
  backend: null,
  elapsedMs: null,
  error: null,
};

const applyResponse = (
  state: TranscriptionState,
  response: WhisperResponse,
): TranscriptionState => {
  switch (response.type) {
    case 'model-progress':
      return { ...state, phase: 'loading-model', modelProgress: response.progress };
    case 'model-ready':
      return { ...state, backend: response.backend, modelProgress: 1 };
    case 'transcribing':
      return { ...state, phase: 'transcribing', totalSlices: response.totalSlices };
    case 'slice-done':
      return { ...state, completedSlices: response.completedSlices };
    case 'result':
      return { ...state, phase: 'done', elapsedMs: response.elapsedMs };
    case 'cancelled':
      return { ...state, phase: 'cancelled' };
    case 'error':
      return { ...state, phase: 'error', error: response.message };
  }
};

const reduce = (state: TranscriptionState, action: Action): TranscriptionState => {
  switch (action.type) {
    case 'decode':
      return { ...INITIAL_STATE, phase: 'decoding', backend: state.backend };
    case 'fail':
      return { ...state, phase: 'error', error: action.message };
    case 'worker':
      return applyResponse(state, action.response);
  }
};

export const useTranscriber = (): {
  state: TranscriptionState;
  transcribe: (file: File, model: WhisperModelId, language: TranscriptionLanguage) => Promise<void>;
  cancel: () => void;
} => {
  const [state, dispatch] = useReducer(reduce, INITIAL_STATE);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/whisper.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.addEventListener('message', (event: MessageEvent<WhisperResponse>) => {
      const response = event.data;
      if (response.type === 'slice-done') {
        useEditorStore.getState().appendSegments(response.segments);
      }
      dispatch({ type: 'worker', response });
    });
    worker.addEventListener('error', () => {
      dispatch({ type: 'fail', message: 'El motor de transcripción no pudo iniciarse.' });
    });
    workerRef.current = worker;

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const transcribe = useCallback(
    async (file: File, model: WhisperModelId, language: TranscriptionLanguage): Promise<void> => {
      const worker = workerRef.current;
      if (!worker) return;

      const check = checkMediaFile(file);
      if (!check.accepted) {
        dispatch({ type: 'fail', message: REJECTION_MESSAGE[check.reason] });
        return;
      }

      dispatch({ type: 'decode' });

      try {
        const { samples, durationS } = await decodeToMono16k(file);
        const request: WhisperRequest = { type: 'transcribe', samples, durationS, model, language };
        worker.postMessage(request, [samples.buffer]);
      } catch {
        dispatch({
          type: 'fail',
          message: 'No se pudo leer el audio de este archivo. Prueba con otro formato.',
        });
      }
    },
    [],
  );

  const cancel = useCallback((): void => {
    const request: WhisperRequest = { type: 'cancel' };
    workerRef.current?.postMessage(request);
  }, []);

  return { state, transcribe, cancel };
};
