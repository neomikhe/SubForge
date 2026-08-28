import { useMemo, useState, type JSX } from 'react';
import { countMatches } from '../core/find-replace';
import { useEditorStore, useSegments } from '../store/editor-store';

export const FindReplacePanel = (): JSX.Element | null => {
  const segments = useSegments();
  const replaceEverywhere = useEditorStore((state) => state.replaceEverywhere);
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);

  const matches = useMemo(
    () => countMatches(segments, query, { caseSensitive }),
    [segments, query, caseSensitive],
  );

  if (segments.length === 0) return null;

  return (
    <section className="panel find-replace">
      <div className="field-row">
        <label className="field">
          <span>Buscar</span>
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
          />
        </label>

        <label className="field">
          <span>Reemplazar por</span>
          <input
            value={replacement}
            onChange={(event) => {
              setReplacement(event.target.value);
            }}
          />
        </label>
      </div>

      <div className="find-actions">
        <label className="checkbox">
          <input
            type="checkbox"
            checked={caseSensitive}
            onChange={(event) => {
              setCaseSensitive(event.target.checked);
            }}
          />
          <span>Distinguir mayúsculas</span>
        </label>

        <span className="muted">
          {query.length === 0 ? 'Escribe algo para buscar' : `${matches.toString()} coincidencias`}
        </span>

        <button
          type="button"
          disabled={matches === 0}
          onClick={() => {
            replaceEverywhere(query, replacement, { caseSensitive });
          }}
        >
          Reemplazar todo
        </button>
      </div>
    </section>
  );
};
