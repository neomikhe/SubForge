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

const midpointOf = (segment: Segment): number => (segment.start + segment.end) / 2;

export const shiftSegments = (segments: Segment[], offsetS: number): Segment[] =>
  segments.map((segment) => ({
    ...segment,
    start: segment.start + offsetS,
    end: segment.end + offsetS,
  }));

export const appendSlice = (existing: Segment[], incoming: Segment[]): Segment[] => {
  const lastEnd = existing.at(-1)?.end ?? Number.NEGATIVE_INFINITY;
  const fresh: Segment[] = [];

  for (const segment of incoming) {
    if (midpointOf(segment) < lastEnd) continue;

    fresh.push({
      ...segment,
      id: `segment-${(existing.length + fresh.length + 1).toString()}`,
      start: Math.max(segment.start, lastEnd),
    });
  }

  return [...existing, ...fresh];
};
