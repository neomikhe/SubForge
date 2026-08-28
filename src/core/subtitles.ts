import type { Segment } from './types';

export type SubtitleFormat = 'srt' | 'vtt';

const MIN_CUE_DURATION_S = 0.08;
const BYTE_ORDER_MARK = '\uFEFF';
const TIMECODE = /^(?:(\d{1,3}):)?(\d{1,2}):(\d{1,2})[.,](\d{1,3})$/;
const CUE_SEPARATOR = /\r?\n\r?\n+/;
const LINE_SEPARATOR = /\r?\n/;
const SKIPPED_BLOCK = /^(WEBVTT|NOTE|STYLE|REGION)\b/;

const padTwo = (value: number): string => value.toString().padStart(2, '0');
const padThree = (value: number): string => value.toString().padStart(3, '0');

const toTimecode = (seconds: number, millisecondSeparator: string): string => {
  const safeSeconds = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const totalMilliseconds = Math.round(safeSeconds * 1000);
  const milliseconds = totalMilliseconds % 1000;
  const totalSeconds = Math.floor(totalMilliseconds / 1000);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  return `${padTwo(hours)}:${padTwo(minutes)}:${padTwo(remainingSeconds)}${millisecondSeparator}${padThree(milliseconds)}`;
};

export const toSrtTimecode = (seconds: number): string => toTimecode(seconds, ',');
export const toVttTimecode = (seconds: number): string => toTimecode(seconds, '.');

export const parseTimecode = (raw: string): number | null => {
  const match = TIMECODE.exec(raw.trim());
  if (!match) return null;

  const [, hours = '0', minutes = '0', seconds = '0', fraction = '0'] = match;
  const milliseconds = Number(fraction.padEnd(3, '0'));

  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds) + milliseconds / 1000;
};

const serializeCue = (segment: Segment, index: number, format: SubtitleFormat): string => {
  const timecode = format === 'srt' ? toSrtTimecode : toVttTimecode;
  const header = `${timecode(segment.start)} --> ${timecode(segment.end)}`;

  return format === 'srt'
    ? `${(index + 1).toString()}\n${header}\n${segment.text}`
    : `${header}\n${segment.text}`;
};

export const serializeSegments = (segments: Segment[], format: SubtitleFormat): string => {
  if (segments.length === 0) return format === 'vtt' ? 'WEBVTT\n' : '';

  const cues = segments.map((segment, index) => serializeCue(segment, index, format)).join('\n\n');
  const prefix = format === 'vtt' ? 'WEBVTT\n\n' : '';

  return `${prefix}${cues}\n`;
};

const parseCue = (block: string, index: number): Segment | null => {
  const lines = block.split(LINE_SEPARATOR);
  const headerIndex = lines.findIndex((line) => line.includes('-->'));
  if (headerIndex === -1) return null;

  const [rawStart, rawEnd] = (lines[headerIndex] ?? '').split('-->');
  if (rawStart === undefined || rawEnd === undefined) return null;

  const start = parseTimecode(rawStart);
  const end = parseTimecode(rawEnd.split(/\s+/).filter(Boolean)[0] ?? '');
  if (start === null || end === null) return null;

  const text = lines
    .slice(headerIndex + 1)
    .join('\n')
    .trim();
  if (text.length === 0) return null;

  return {
    id: `segment-${(index + 1).toString()}`,
    start,
    end: end > start ? end : start + MIN_CUE_DURATION_S,
    text,
  };
};

export const parseSubtitles = (source: string): Segment[] => {
  const withoutMark = source.startsWith(BYTE_ORDER_MARK) ? source.slice(1) : source;
  const segments: Segment[] = [];

  for (const block of withoutMark.trim().split(CUE_SEPARATOR)) {
    const trimmed = block.trim();
    if (trimmed.length === 0 || SKIPPED_BLOCK.test(trimmed)) continue;

    const segment = parseCue(trimmed, segments.length);
    if (segment) segments.push(segment);
  }

  return segments;
};
