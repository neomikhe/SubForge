import { describe, expect, it } from 'vitest';
import { canRedo, canUndo, commit, createHistory, redo, undo } from './history';

describe('createHistory', () => {
  it('empieza sin pasado ni futuro', () => {
    const history = createHistory('a');

    expect(history).toEqual({ past: [], present: 'a', future: [] });
    expect(canUndo(history)).toBe(false);
    expect(canRedo(history)).toBe(false);
  });
});

describe('commit', () => {
  it('mueve el presente al pasado', () => {
    const history = commit(createHistory('a'), 'b');

    expect(history.past).toEqual(['a']);
    expect(history.present).toBe('b');
  });

  it('descarta el futuro al escribir tras deshacer', () => {
    const history = undo(commit(createHistory('a'), 'b'));

    expect(canRedo(history)).toBe(true);
    expect(canRedo(commit(history, 'c'))).toBe(false);
  });

  it('limita el historial a 50 entradas', () => {
    let history = createHistory(0);
    for (let step = 1; step <= 60; step += 1) history = commit(history, step);

    expect(history.past).toHaveLength(50);
    expect(history.past[0]).toBe(10);
  });
});

describe('undo y redo', () => {
  it('vuelve al estado anterior y avanza de nuevo', () => {
    const edited = commit(createHistory('a'), 'b');
    const undone = undo(edited);

    expect(undone.present).toBe('a');
    expect(redo(undone).present).toBe('b');
  });

  it('recorre varios pasos en ambos sentidos', () => {
    const history = commit(commit(createHistory('a'), 'b'), 'c');
    const twiceBack = undo(undo(history));

    expect(twiceBack.present).toBe('a');
    expect(redo(redo(twiceBack)).present).toBe('c');
  });

  it('no hace nada sin pasado ni sin futuro', () => {
    const history = createHistory('a');

    expect(undo(history)).toEqual(history);
    expect(redo(history)).toEqual(history);
  });

  it('mantiene la coherencia de canUndo y canRedo', () => {
    const edited = commit(createHistory('a'), 'b');

    expect(canUndo(edited)).toBe(true);
    expect(canRedo(edited)).toBe(false);
    expect(canRedo(undo(edited))).toBe(true);
  });
});
