import { useState, type JSX } from 'react';
import { SegmentList } from './components/SegmentList';
import { TranscriptionForm } from './components/TranscriptionForm';
import { TranscriptionStatus } from './components/TranscriptionStatus';
import type { TranscriptionLanguage, WhisperModelId } from './core/whisper-protocol';
import { useTranscriber } from './lib/use-transcriber';

const BUSY_PHASES: readonly string[] = ['decoding', 'loading-model', 'transcribing'];

export const App = (): JSX.Element => {
  const { state, transcribe } = useTranscriber();
  const [model, setModel] = useState<WhisperModelId>('tiny');
  const [language, setLanguage] = useState<TranscriptionLanguage>('spanish');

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
        disabled={BUSY_PHASES.includes(state.phase)}
        onModelChange={setModel}
        onLanguageChange={setLanguage}
        onFileSelect={(file) => {
          void transcribe(file, model, language);
        }}
      />

      <TranscriptionStatus state={state} />
      <SegmentList segments={state.segments} />
    </main>
  );
};
