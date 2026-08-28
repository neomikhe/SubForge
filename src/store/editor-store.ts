import { create } from 'zustand';
import { replaceAll, type SearchOptions } from '../core/find-replace';
import { canRedo, canUndo, commit, createHistory, redo, undo, type History } from '../core/history';
import type { Project } from '../core/project';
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
  project: Project | null;
  activeSegmentId: string | null;
  selectedSegmentId: string | null;
  startProject: (project: Project) => void;
  openProject: (project: Project) => void;
  closeProject: () => void;
  appendSegments: (segments: Segment[]) => void;
  replaceSegments: (segments: Segment[]) => void;
  setActiveSegment: (id: string | null) => void;
  selectSegment: (id: string | null) => void;
  editText: (id: string, text: string) => void;
  editTiming: (id: string, timing: Timing) => void;
  nudge: (id: string, deltaS: number) => void;
  split: (id: string, timeS: number) => void;
  merge: (id: string) => void;
  replaceEverywhere: (query: string, replacement: string, options: SearchOptions) => void;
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

  const load = (project: Project, segments: Segment[]): void => {
    set({
      project,
      history: createHistory(segments),
      activeSegmentId: null,
      selectedSegmentId: null,
    });
  };

  return {
    history: createHistory<Segment[]>([]),
    project: null,
    activeSegmentId: null,
    selectedSegmentId: null,

    startProject: (project) => {
      load(project, []);
    },

    openProject: (project) => {
      load(project, project.segments);
    },

    closeProject: () => {
      set({
        project: null,
        history: createHistory<Segment[]>([]),
        activeSegmentId: null,
        selectedSegmentId: null,
      });
    },

    appendSegments: (segments) => {
      set((state) => ({
        history: { ...state.history, present: [...state.history.present, ...segments] },
      }));
    },

    replaceSegments: (segments) => {
      apply(() => segments);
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

    replaceEverywhere: (query, replacement, options) => {
      apply((segments) => replaceAll(segments, query, replacement, options));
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
