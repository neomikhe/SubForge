import type { JSX } from 'react';
import { useCanRedo, useCanUndo, useEditorStore, useSegments } from '../store/editor-store';
import { findOverlaps } from '../core/segments';

export const EditorToolbar = (): JSX.Element | null => {
  const segments = useSegments();
  const canUndo = useCanUndo();
  const canRedo = useCanRedo();
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);

  if (segments.length === 0) return null;

  const overlapCount = findOverlaps(segments).length;

  return (
    <section className="panel toolbar">
      <div className="toolbar-actions">
        <button type="button" onClick={undo} disabled={!canUndo}>
          Deshacer
        </button>
        <button type="button" onClick={redo} disabled={!canRedo}>
          Rehacer
        </button>
      </div>

      <p className="muted">
        {segments.length.toString()} segmentos
        {overlapCount > 0 && ` · ${overlapCount.toString()} con solape`}
      </p>
    </section>
  );
};
