import { useEffect, useRef, useState, type JSX } from 'react';
import { EditorToolbar } from './components/EditorToolbar';
import { MediaDropZone } from './components/MediaDropZone';
import { MediaPlayer } from './components/MediaPlayer';
import { SegmentList } from './components/SegmentList';
import { TranscriptionForm } from './components/TranscriptionForm';
import { TranscriptionStatus } from './components/TranscriptionStatus';
import type { TranscriptionLanguage, WhisperModelId } from './core/whisper-protocol';
import { useKeyboardShortcuts } from './lib/use-keyboard-shortcuts';
import { useTranscriber } from './lib/use-transcriber';
import { useEditorStore } from './store/editor-store';

const BUSY_PHASES = new Set(['decoding', 'loading-model', 'transcribing']);

export const App = (): JSX.Element => {
  const { state, transcribe } = useTranscriber();
  const [model, setModel] = useState<WhisperModelId>('tiny');
  const [language, setLanguage] = useState<TranscriptionLanguage>('spanish');
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const isBusy = BUSY_PHASES.has(state.phase);

  useKeyboardShortcuts(videoRef);

  useEffect(() => {
    if (mediaUrl === null) return;
    return () => {
      URL.revokeObjectURL(mediaUrl);
    };
  }, [mediaUrl]);

  const seekTo = (timeS: number): void => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = timeS;
  };

  const splitAtPlayhead = (id: string): void => {
    const video = videoRef.current;
    if (video) useEditorStore.getState().split(id, video.currentTime);
  };

  const startTranscription = (file: File): void => {
    setMediaUrl(URL.createObjectURL(file));
    void transcribe(file, model, language);
  };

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

      <MediaDropZone disabled={isBusy} onSelect={startTranscription} />

      {mediaUrl !== null && <MediaPlayer mediaUrl={mediaUrl} videoRef={videoRef} />}

      <TranscriptionStatus state={state} />
      <EditorToolbar />
      <SegmentList onSeek={seekTo} onSplit={splitAtPlayhead} />
    </main>
  );
};
