import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { Segment } from '../core/types';
import type {
  TranscriptionLanguage,
  WhisperBackend,
  WhisperModelId,
  WhisperRequest,
  WhisperResponse,
} from '../core/whisper-protocol';
import { decodeToMono16k } from './decode-audio';

export type TranscriptionPhase =
  'idle' | 'decoding' | 'loading-model' | 'transcribing' | 'done' | 'error';

export type TranscriptionState = {
  phase: TranscriptionPhase;
  modelProgress: number;
  backend: WhisperBackend | null;
  segments: Segment[];
  elapsedMs: number | null;
  error: string | null;
};

type Action =
  | { type: 'decode' }
  | { type: 'fail'; message: string }
  | { type: 'worker'; response: WhisperResponse };

const INITIAL_STATE: TranscriptionState = {
  phase: 'idle',
  modelProgress: 0,
  backend: null,
  segments: [],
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
      return { ...state, backend: response.backend };
    case 'transcribing':
      return { ...state, phase: 'transcribing', modelProgress: 1 };
    case 'result':
      return {
        ...state,
        phase: 'done',
        segments: response.segments,
        elapsedMs: response.elapsedMs,
      };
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
} => {
  const [state, dispatch] = useReducer(reduce, INITIAL_STATE);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL('../workers/whisper.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.addEventListener('message', (event: MessageEvent<WhisperResponse>) => {
      dispatch({ type: 'worker', response: event.data });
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

  return { state, transcribe };
};
