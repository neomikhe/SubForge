import type { JSX } from 'react';
import { formatTimecode } from '../core/time';
import type { Segment } from '../core/types';

type Props = {
  segments: Segment[];
};

export const SegmentList = ({ segments }: Props): JSX.Element | null => {
  if (segments.length === 0) return null;

  return (
    <ol className="segments">
      {segments.map((segment) => (
        <li key={segment.id} className="segment">
          <span className="timecode">
            {formatTimecode(segment.start)} → {formatTimecode(segment.end)}
          </span>
          <p>{segment.text}</p>
        </li>
      ))}
    </ol>
  );
};
