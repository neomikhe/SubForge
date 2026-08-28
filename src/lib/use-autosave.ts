import { useEffect, useState } from 'react';
import { withSegments } from '../core/project';
import { useEditorStore, useSegments } from '../store/editor-store';
import { saveProject } from './project-storage';

const AUTOSAVE_DELAY_MS = 1000;

export type AutosaveState = 'idle' | 'saving' | 'saved' | 'error';

export const useAutosave = (): AutosaveState => {
  const project = useEditorStore((state) => state.project);
  const segments = useSegments();
  const [status, setStatus] = useState<AutosaveState>('idle');

  useEffect(() => {
    if (!project) return;

    const timer = setTimeout(() => {
      setStatus('saving');
      saveProject(withSegments(project, segments, Date.now()))
        .then(() => {
          setStatus('saved');
        })
        .catch(() => {
          setStatus('error');
        });
    }, AUTOSAVE_DELAY_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [project, segments]);

  return status;
};
