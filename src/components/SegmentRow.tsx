import { useEffect, useState, type JSX } from 'react';
import { formatTimecode } from '../core/time';
import { parseTimecode } from '../core/subtitles';
import type { Segment } from '../core/types';

type Props = {
  segment: Segment;
  isActive: boolean;
  isOverlapping: boolean;
  onSeek: (timeS: number) => void;
  onTextChange: (id: string, text: string) => void;
  onTimingChange: (id: string, timing: { start: number; end: number }) => void;
  onSplit: (id: string) => void;
  onMerge: (id: string) => void;
  onSelect: (id: string) => void;
};

type TimecodeFieldProps = {
  label: string;
  seconds: number;
  onCommit: (seconds: number) => void;
};

const TimecodeField = ({ label, seconds, onCommit }: TimecodeFieldProps): JSX.Element => {
  const [draft, setDraft] = useState(() => formatTimecode(seconds));

  useEffect(() => {
    setDraft(formatTimecode(seconds));
  }, [seconds]);

  const commitDraft = (): void => {
    const parsed = parseTimecode(draft);
    if (parsed === null) setDraft(formatTimecode(seconds));
    else onCommit(parsed);
  };

  return (
    <input
      className="timecode-field"
      aria-label={label}
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onBlur={commitDraft}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
      }}
    />
  );
};

export const SegmentRow = ({
  segment,
  isActive,
  isOverlapping,
  onSeek,
  onTextChange,
  onTimingChange,
  onSplit,
  onMerge,
  onSelect,
}: Props): JSX.Element => {
  const [draft, setDraft] = useState(segment.text);

  useEffect(() => {
    setDraft(segment.text);
  }, [segment.text]);

  return (
    <article
      className={`segment${isActive ? ' is-active' : ''}${isOverlapping ? ' is-overlapping' : ''}`}
      onFocus={() => {
        onSelect(segment.id);
      }}
    >
      <header className="segment-head">
        <button
          type="button"
          className="timecode"
          onClick={() => {
            onSeek(segment.start);
          }}
        >
          ▶ {formatTimecode(segment.start)}
        </button>

        <div className="segment-times">
          <TimecodeField
            label={`Inicio de ${segment.id}`}
            seconds={segment.start}
            onCommit={(start) => {
              onTimingChange(segment.id, { start, end: segment.end });
            }}
          />
          <TimecodeField
            label={`Fin de ${segment.id}`}
            seconds={segment.end}
            onCommit={(end) => {
              onTimingChange(segment.id, { start: segment.start, end });
            }}
          />
        </div>
      </header>

      <textarea
        className="segment-text"
        aria-label={`Texto de ${segment.id}`}
        rows={2}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
        }}
        onBlur={() => {
          onTextChange(segment.id, draft);
        }}
      />

      <footer className="segment-actions">
        <button
          type="button"
          onClick={() => {
            onSplit(segment.id);
          }}
        >
          Dividir aquí
        </button>
        <button
          type="button"
          onClick={() => {
            onMerge(segment.id);
          }}
        >
          Unir con el siguiente
        </button>
        {isOverlapping && <span className="warning">Se solapa con el siguiente</span>}
      </footer>
    </article>
  );
};
