import type { Segment } from './types';

export type SearchOptions = { caseSensitive: boolean };

const escapeForPattern = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildMatcher = (query: string, options: SearchOptions): RegExp =>
  new RegExp(escapeForPattern(query), options.caseSensitive ? 'g' : 'gi');

export const countMatches = (
  segments: Segment[],
  query: string,
  options: SearchOptions,
): number => {
  if (query.length === 0) return 0;

  const matcher = buildMatcher(query, options);
  return segments.reduce((total, segment) => total + (segment.text.match(matcher)?.length ?? 0), 0);
};

export const replaceAll = (
  segments: Segment[],
  query: string,
  replacement: string,
  options: SearchOptions,
): Segment[] => {
  if (query.length === 0) return segments;

  const matcher = buildMatcher(query, options);
  let changed = false;

  const updated = segments.map((segment) => {
    const text = segment.text.replace(matcher, () => replacement);
    if (text === segment.text) return segment;
    changed = true;
    return { ...segment, text };
  });

  return changed ? updated : segments;
};
