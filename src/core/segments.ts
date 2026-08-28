import type { Segment } from './types';

export type TranscriptionChunk = {
  timestamp: [number, number | null];
  text: string;
};

const MIN_SEGMENT_DURATION_S = 0.08;

const resolveEnd = (
  chunk: TranscriptionChunk,
  nextStart: number | undefined,
  mediaDurationS: number,
): number => {
  const declaredEnd = chunk.timestamp[1];
  if (declaredEnd !== null && declaredEnd > chunk.timestamp[0]) return declaredEnd;
  const fallback = nextStart ?? mediaDurationS;
  return Math.max(fallback, chunk.timestamp[0] + MIN_SEGMENT_DURATION_S);
};

export const toSegments = (chunks: TranscriptionChunk[], mediaDurationS: number): Segment[] => {
  const usable = chunks.filter((chunk) => chunk.text.trim().length > 0);

  return usable.map((chunk, index) => ({
    id: `segment-${(index + 1).toString()}`,
    start: Math.max(0, chunk.timestamp[0]),
    end: resolveEnd(chunk, usable[index + 1]?.timestamp[0], mediaDurationS),
    text: chunk.text.trim(),
  }));
};

export const findOverlaps = (segments: Segment[]): Segment[] =>
  segments.filter((segment, index) => {
    const next = segments[index + 1];
    return next !== undefined && next.start < segment.end;
  });
