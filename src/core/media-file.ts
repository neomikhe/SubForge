export const ACCEPTED_EXTENSIONS = [
  'mp3',
  'wav',
  'm4a',
  'aac',
  'flac',
  'ogg',
  'opus',
  'webm',
  'mp4',
  'mov',
  'mkv',
  'avi',
] as const;

export type MediaRejection = 'empty' | 'unsupported-format';

export type MediaCheck = { accepted: true } | { accepted: false; reason: MediaRejection };

const extensionOf = (name: string): string => {
  const lastDot = name.lastIndexOf('.');
  return lastDot === -1 ? '' : name.slice(lastDot + 1).toLowerCase();
};

const hasMediaType = (type: string): boolean =>
  type.startsWith('audio/') || type.startsWith('video/');

const hasAcceptedExtension = (name: string): boolean => {
  const extension = extensionOf(name);
  return ACCEPTED_EXTENSIONS.some((accepted) => accepted === extension);
};

export const checkMediaFile = (file: { name: string; type: string; size: number }): MediaCheck => {
  if (file.size === 0) return { accepted: false, reason: 'empty' };
  if (hasMediaType(file.type) || hasAcceptedExtension(file.name)) return { accepted: true };
  return { accepted: false, reason: 'unsupported-format' };
};
