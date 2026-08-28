import type { JSX } from 'react';
import { formatDuration } from '../core/time';
import type { TranscriptionPhase, TranscriptionState } from '../lib/use-transcriber';

type Props = {
  state: TranscriptionState;
};

const PHASE_LABEL: Record<TranscriptionPhase, string> = {
  idle: 'Elige un archivo para empezar',
  decoding: 'Decodificando el audio…',
  'loading-model': 'Descargando el modelo…',
  transcribing: 'Transcribiendo en tu dispositivo…',
  done: 'Transcripción terminada',
  error: 'Algo ha fallado',
};

const BACKEND_LABEL = { webgpu: 'WebGPU', wasm: 'WASM' } as const;

export const TranscriptionStatus = ({ state }: Props): JSX.Element => (
  <section className="panel status" aria-live="polite">
    <div className="status-head">
      <strong>{PHASE_LABEL[state.phase]}</strong>
      {state.backend && <span className="badge">{BACKEND_LABEL[state.backend]}</span>}
    </div>

    {state.phase === 'loading-model' && (
      <progress max={1} value={state.modelProgress}>
        {Math.round(state.modelProgress * 100)}%
      </progress>
    )}

    {state.error !== null && <p className="error">{state.error}</p>}

    {state.elapsedMs !== null && (
      <p className="muted">
        {state.segments.length} segmentos en {formatDuration(state.elapsedMs)}
      </p>
    )}
  </section>
);
