import { useState, type JSX } from 'react';
import { MediaDropZone } from './components/MediaDropZone';
import { SegmentList } from './components/SegmentList';
import { TranscriptionForm } from './components/TranscriptionForm';
import { TranscriptionStatus } from './components/TranscriptionStatus';
import type { TranscriptionLanguage, WhisperModelId } from './core/whisper-protocol';
import { useTranscriber } from './lib/use-transcriber';

const BUSY_PHASES = new Set(['decoding', 'loading-model', 'transcribing']);

export const App = (): JSX.Element => {
  const { state, transcribe } = useTranscriber();
  const [model, setModel] = useState<WhisperModelId>('tiny');
  const [language, setLanguage] = useState<TranscriptionLanguage>('spanish');
  const isBusy = BUSY_PHASES.has(state.phase);

  return (
    <main className="app">
      <header className="hero">
        <h1>SubForge</h1>
        <p>
          Transcribe audio y video en tu propio dispositivo. Ningún archivo sale de tu navegador.
        </p>
      </header>

      <TranscriptionForm
        model={model}
        language={language}
        disabled={isBusy}
        onModelChange={setModel}
        onLanguageChange={setLanguage}
      />

      <MediaDropZone
        disabled={isBusy}
        onSelect={(file) => {
          void transcribe(file, model, language);
        }}
      />

      <TranscriptionStatus state={state} />
      <SegmentList segments={state.segments} />
    </main>
  );
};
