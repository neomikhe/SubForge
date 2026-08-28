import type { Segment } from './types';
import type { TranscriptionLanguage, WhisperModelId } from './whisper-protocol';

export type Project = {
  id: string;
  name: string;
  mediaName: string;
  language: TranscriptionLanguage;
  model: WhisperModelId;
  segments: Segment[];
  createdAt: number;
  updatedAt: number;
};

export type ProjectSummary = {
  id: string;
  name: string;
  mediaName: string;
  durationS: number;
  segmentCount: number;
  updatedAt: number;
};

const UNTITLED = 'Proyecto sin título';

export const deriveProjectName = (mediaName: string): string => {
  const withoutExtension = mediaName.replace(/\.[^.]+$/, '').trim();
  return withoutExtension.length > 0 ? withoutExtension : UNTITLED;
};

export const createProject = (input: {
  id: string;
  mediaName: string;
  language: TranscriptionLanguage;
  model: WhisperModelId;
  now: number;
}): Project => ({
  id: input.id,
  name: deriveProjectName(input.mediaName),
  mediaName: input.mediaName,
  language: input.language,
  model: input.model,
  segments: [],
  createdAt: input.now,
  updatedAt: input.now,
});

export const withSegments = (project: Project, segments: Segment[], now: number): Project => ({
  ...project,
  segments,
  updatedAt: now,
});

export const summarize = (project: Project): ProjectSummary => ({
  id: project.id,
  name: project.name,
  mediaName: project.mediaName,
  durationS: project.segments.at(-1)?.end ?? 0,
  segmentCount: project.segments.length,
  updatedAt: project.updatedAt,
});

export const sortByRecent = (summaries: ProjectSummary[]): ProjectSummary[] =>
  [...summaries].sort((left, right) => right.updatedAt - left.updatedAt);
