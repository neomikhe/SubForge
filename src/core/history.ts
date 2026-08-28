export type History<T> = {
  past: T[];
  present: T;
  future: T[];
};

const MAX_HISTORY_ENTRIES = 50;

export const createHistory = <T>(present: T): History<T> => ({
  past: [],
  present,
  future: [],
});

export const commit = <T>(history: History<T>, present: T): History<T> => ({
  past: [...history.past, history.present].slice(-MAX_HISTORY_ENTRIES),
  present,
  future: [],
});

export const canUndo = <T>(history: History<T>): boolean => history.past.length > 0;
export const canRedo = <T>(history: History<T>): boolean => history.future.length > 0;

export const undo = <T>(history: History<T>): History<T> => {
  const previous = history.past.at(-1);
  if (previous === undefined) return history;

  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
};

export const redo = <T>(history: History<T>): History<T> => {
  const [next, ...rest] = history.future;
  if (next === undefined) return history;

  return {
    past: [...history.past, history.present],
    present: next,
    future: rest,
  };
};
