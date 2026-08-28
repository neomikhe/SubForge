import { useEffect, useRef, useState, type JSX } from 'react';
import { EditorToolbar } from './components/EditorToolbar';
import { FindReplacePanel } from './components/FindReplacePanel';
import { MediaDropZone } from './components/MediaDropZone';
import { MediaPlayer } from './components/MediaPlayer';
import { Onboarding } from './components/Onboarding';
import { RecentProjects } from './components/RecentProjects';
import { SegmentList } from './components/SegmentList';
import { SubtitleActions } from './components/SubtitleActions';
import { TranscriptionForm } from './components/TranscriptionForm';
import { TranscriptionStatus } from './components/TranscriptionStatus';
import { createProject } from './core/project';
import type { Segment } from './core/types';
import type { TranscriptionLanguage, WhisperModelId } from './core/whisper-protocol';
import { useAutosave } from './lib/use-autosave';
import { useKeyboardShortcuts } from './lib/use-keyboard-shortcuts';
import { useTranscriber } from './lib/use-transcriber';
import { useEditorStore, useSegments } from './store/editor-store';

const BUSY_PHASES = new Set(['decoding', 'loading-model', 'transcribing']);

const AUTOSAVE_LABEL = {
  idle: '',
  saving: 'Guardando…',
  saved: 'Guardado en este dispositivo',
  error: 'No se pudo guardar el proyecto',
} as const;

export const App = (): JSX.Element => {
  const { state, transcribe, cancel } = useTranscriber();
  const segments = useSegments();
  const project = useEditorStore((editor) => editor.project);
  const autosave = useAutosave();
  const [model, setModel] = useState<WhisperModelId>('tiny');
  const [language, setLanguage] = useState<TranscriptionLanguage>('spanish');
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const isBusy = BUSY_PHASES.has(state.phase);
  const needsMedia = project !== null && segments.length > 0 && mediaUrl === null;

  useKeyboardShortcuts(videoRef);

  useEffect(() => {
    if (mediaUrl === null) return;
    return () => {
      URL.revokeObjectURL(mediaUrl);
    };
  }, [mediaUrl]);

  const seekTo = (timeS: number): void => {
    const video = videoRef.current;
    if (video) video.currentTime = timeS;
  };

  const splitAtPlayhead = (id: string): void => {
    const video = videoRef.current;
    if (video) useEditorStore.getState().split(id, video.currentTime);
  };

  const handleFile = (file: File): void => {
    if (needsMedia) {
      setMediaUrl(URL.createObjectURL(file));
      return;
    }

    useEditorStore.getState().startProject(
      createProject({
        id: crypto.randomUUID(),
        mediaName: file.name,
        language,
        model,
        now: Date.now(),
      }),
    );
    setMediaUrl(URL.createObjectURL(file));
    void transcribe(file, model, language);
  };

  const importSubtitles = (imported: Segment[], fileName: string): void => {
    const editor = useEditorStore.getState();
    if (!editor.project) {
      editor.startProject(
        createProject({
          id: crypto.randomUUID(),
          mediaName: fileName,
          language,
          model,
          now: Date.now(),
        }),
      );
    }
    useEditorStore.getState().replaceSegments(imported);
  };

  const startOver = (): void => {
    useEditorStore.getState().closeProject();
    setMediaUrl(null);
  };

  return (
    <main className="app">
      <header className="hero">
        <div>
          <h1>SubForge</h1>
          <p>
            Transcribe audio y video en tu propio dispositivo. Ningún archivo sale de tu navegador.
          </p>
        </div>
        {project !== null && (
          <div className="hero-project">
            <strong>{project.name}</strong>
            <span className="muted">{AUTOSAVE_LABEL[autosave]}</span>
            <button type="button" onClick={startOver} disabled={isBusy}>
              Nuevo proyecto
            </button>
          </div>
        )}
      </header>

      {project === null && <Onboarding />}
      {project === null && <RecentProjects />}

      <TranscriptionForm
        model={model}
        language={language}
        disabled={isBusy}
        onModelChange={setModel}
        onLanguageChange={setLanguage}
      />

      <MediaDropZone disabled={isBusy} needsMedia={needsMedia} onSelect={handleFile} />

      {mediaUrl !== null && <MediaPlayer mediaUrl={mediaUrl} videoRef={videoRef} />}

      <TranscriptionStatus state={state} onCancel={cancel} />
      <EditorToolbar />
      <SubtitleActions onImport={importSubtitles} />
      <FindReplacePanel />
      <SegmentList onSeek={seekTo} onSplit={splitAtPlayhead} />
    </main>
  );
};
