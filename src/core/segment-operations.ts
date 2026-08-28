import type { Segment } from './types';

export const MIN_SEGMENT_DURATION_S = 0.08;
export const NUDGE_STEP_S = 0.1;

const ID_SUFFIX = /^segment-(\d+)$/;

export const nextSegmentId = (segments: Segment[]): string => {
  const highest = segments.reduce((maximum, segment) => {
    const match = ID_SUFFIX.exec(segment.id);
    return match?.[1] === undefined ? maximum : Math.max(maximum, Number(match[1]));
  }, 0);

  return `segment-${(highest + 1).toString()}`;
};

const isSameContent = (left: Segment, right: Segment): boolean =>
  left.start === right.start && left.end === right.end && left.text === right.text;

const replaceById = (
  segments: Segment[],
  id: string,
  update: (segment: Segment) => Segment,
): Segment[] => {
  const index = segments.findIndex((segment) => segment.id === id);
  const target = segments[index];
  if (!target) return segments;

  const updated = update(target);
  if (isSameContent(target, updated)) return segments;

  return segments.map((segment, position) => (position === index ? updated : segment));
};

export const updateSegmentText = (segments: Segment[], id: string, text: string): Segment[] =>
  replaceById(segments, id, (segment) => ({ ...segment, text }));

export const updateSegmentTiming = (
  segments: Segment[],
  id: string,
  timing: { start: number; end: number },
): Segment[] =>
  replaceById(segments, id, (segment) => {
    const start = Math.max(0, timing.start);
    return { ...segment, start, end: Math.max(timing.end, start + MIN_SEGMENT_DURATION_S) };
  });

export const shiftSegment = (segments: Segment[], id: string, deltaS: number): Segment[] =>
  replaceById(segments, id, (segment) => {
    const start = Math.max(0, segment.start + deltaS);
    return { ...segment, start, end: start + (segment.end - segment.start) };
  });

const splitText = (text: string, ratio: number): [string, string] => {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 2) return [text, ''];

  const cut = Math.min(Math.max(Math.round(words.length * ratio), 1), words.length - 1);
  return [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
};

export const splitSegmentAt = (segments: Segment[], id: string, timeS: number): Segment[] => {
  const index = segments.findIndex((segment) => segment.id === id);
  const target = segments[index];
  if (!target) return segments;

  const isInside =
    timeS > target.start + MIN_SEGMENT_DURATION_S && timeS < target.end - MIN_SEGMENT_DURATION_S;
  if (!isInside) return segments;

  const [head, tail] = splitText(target.text, (timeS - target.start) / (target.end - target.start));

  return [
    ...segments.slice(0, index),
    { ...target, end: timeS, text: head },
    { id: nextSegmentId(segments), start: timeS, end: target.end, text: tail },
    ...segments.slice(index + 1),
  ];
};

export const mergeWithNext = (segments: Segment[], id: string): Segment[] => {
  const index = segments.findIndex((segment) => segment.id === id);
  const target = segments[index];
  const next = segments[index + 1];
  if (!target || !next) return segments;

  return [
    ...segments.slice(0, index),
    { ...target, end: next.end, text: `${target.text} ${next.text}`.trim() },
    ...segments.slice(index + 2),
  ];
};

export const findSegmentAt = (segments: Segment[], timeS: number): Segment | null =>
  segments.find((segment) => timeS >= segment.start && timeS < segment.end) ?? null;
