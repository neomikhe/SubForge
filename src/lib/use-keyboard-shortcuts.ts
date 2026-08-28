import { useEffect, type RefObject } from 'react';
import { NUDGE_STEP_S } from '../core/segment-operations';
import { useEditorStore } from '../store/editor-store';

const FORM_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

const isTypingInField = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && FORM_TAGS.has(target.tagName);

const togglePlayback = (video: HTMLVideoElement): void => {
  if (video.paused) void video.play();
  else video.pause();
};

export const useKeyboardShortcuts = (videoRef: RefObject<HTMLVideoElement | null>): void => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (isTypingInField(event.target)) return;

      const store = useEditorStore.getState();
      const isCommand = event.ctrlKey || event.metaKey;

      if (isCommand && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) store.redo();
        else store.undo();
        return;
      }

      if (event.key === ' ' && videoRef.current) {
        event.preventDefault();
        togglePlayback(videoRef.current);
        return;
      }

      if (!event.altKey || !store.selectedSegmentId) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        store.nudge(store.selectedSegmentId, -NUDGE_STEP_S);
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        store.nudge(store.selectedSegmentId, NUDGE_STEP_S);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [videoRef]);
};
