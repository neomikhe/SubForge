import { create } from 'zustand';
import { canRedo, canUndo, commit, createHistory, redo, undo, type History } from '../core/history';
import {
  mergeWithNext,
  shiftSegment,
  splitSegmentAt,
  updateSegmentText,
  updateSegmentTiming,
} from '../core/segment-operations';
import type { Segment } from '../core/types';

type Timing = { start: number; end: number };
type SegmentOperation = (segments: Segment[]) => Segment[];

type EditorStore = {
  history: History<Segment[]>;
  activeSegmentId: string | null;
  selectedSegmentId: string | null;
  resetSegments: (segments: Segment[]) => void;
  appendSegments: (segments: Segment[]) => void;
  setActiveSegment: (id: string | null) => void;
  selectSegment: (id: string | null) => void;
  editText: (id: string, text: string) => void;
  editTiming: (id: string, timing: Timing) => void;
  nudge: (id: string, deltaS: number) => void;
  split: (id: string, timeS: number) => void;
  merge: (id: string) => void;
  undo: () => void;
  redo: () => void;
};

export const useEditorStore = create<EditorStore>()((set) => {
  const apply = (operation: SegmentOperation): void => {
    set((state) => {
      const next = operation(state.history.present);
      if (next === state.history.present) return state;
      return { history: commit(state.history, next) };
    });
  };

  return {
    history: createHistory<Segment[]>([]),
    activeSegmentId: null,
    selectedSegmentId: null,

    resetSegments: (segments) => {
      set({ history: createHistory(segments), activeSegmentId: null, selectedSegmentId: null });
    },

    appendSegments: (segments) => {
      set((state) => ({
        history: { ...state.history, present: [...state.history.present, ...segments] },
      }));
    },

    setActiveSegment: (id) => {
      set({ activeSegmentId: id });
    },

    selectSegment: (id) => {
      set({ selectedSegmentId: id });
    },

    editText: (id, text) => {
      apply((segments) => updateSegmentText(segments, id, text));
    },

    editTiming: (id, timing) => {
      apply((segments) => updateSegmentTiming(segments, id, timing));
    },

    nudge: (id, deltaS) => {
      apply((segments) => shiftSegment(segments, id, deltaS));
    },

    split: (id, timeS) => {
      apply((segments) => splitSegmentAt(segments, id, timeS));
    },

    merge: (id) => {
      apply((segments) => mergeWithNext(segments, id));
    },

    undo: () => {
      set((state) => ({ history: undo(state.history) }));
    },

    redo: () => {
      set((state) => ({ history: redo(state.history) }));
    },
  };
});

export const useSegments = (): Segment[] => useEditorStore((state) => state.history.present);
export const useCanUndo = (): boolean => useEditorStore((state) => canUndo(state.history));
export const useCanRedo = (): boolean => useEditorStore((state) => canRedo(state.history));
