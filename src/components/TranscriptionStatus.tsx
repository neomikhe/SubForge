import type { JSX } from 'react';
import { formatDuration } from '../core/time';
import { useSegments } from '../store/editor-store';
import type { TranscriptionPhase, TranscriptionState } from '../lib/use-transcriber';

type Props = {
  state: TranscriptionState;
  onCancel: () => void;
};

type Progress = { value: number; label: string };

const PHASE_LABEL: Record<TranscriptionPhase, string> = {
  idle: 'Elige un archivo para empezar',
  decoding: 'Decodificando el audio…',
  'loading-model': 'Descargando el modelo…',
  transcribing: 'Transcribiendo en tu dispositivo…',
  done: 'Transcripción terminada',
  cancelled: 'Transcripción cancelada',
  error: 'Algo ha fallado',
};

const BACKEND_LABEL = { webgpu: 'WebGPU', wasm: 'WASM' } as const;

const asPercent = (value: number): string => `${Math.round(value * 100).toString()} %`;

const progressOf = (state: TranscriptionState): Progress | null => {
  if (state.phase === 'loading-model') {
    return { value: state.modelProgress, label: asPercent(state.modelProgress) };
  }
  if (state.phase === 'transcribing' && state.totalSlices > 0) {
    const value = state.completedSlices / state.totalSlices;
    const done = state.completedSlices.toString();
    const total = state.totalSlices.toString();
    return { value, label: `${done} de ${total} · ${asPercent(value)}` };
  }
  return null;
};

export const TranscriptionStatus = ({ state, onCancel }: Props): JSX.Element | null => {
  const segments = useSegments();
  const progress = progressOf(state);

  if (state.phase === 'idle' && segments.length > 0) return null;

  return (
    <section className="panel status" aria-live="polite">
      <div className="status-head">
        <strong>{PHASE_LABEL[state.phase]}</strong>
        <div className="status-aside">
          {state.phase === 'transcribing' && (
            <button type="button" onClick={onCancel}>
              Cancelar
            </button>
          )}
          {state.backend && <span className="badge">{BACKEND_LABEL[state.backend]}</span>}
        </div>
      </div>

      {progress && (
        <div className="progress-row">
          <progress max={1} value={progress.value} aria-label={PHASE_LABEL[state.phase]} />
          <span className="muted">{progress.label}</span>
        </div>
      )}

      {state.error !== null && <p className="error">{state.error}</p>}

      {state.elapsedMs !== null && (
        <p className="muted">
          {segments.length.toString()} segmentos en {formatDuration(state.elapsedMs)}
        </p>
      )}
    </section>
  );
};
