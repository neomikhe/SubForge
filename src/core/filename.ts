const UNSAFE_CHARACTERS = /[\\/:*?"<>|]/g;
const REPEATED_SPACES = /\s+/g;
const LEADING_DOTS = /^\.+/;
const MAX_BASE_LENGTH = 80;
const FALLBACK = 'subtitulos';

const isPrintable = (character: string): boolean => {
  const code = character.codePointAt(0) ?? 0;
  return code > 31 && code !== 127;
};

export const toSafeFilename = (name: string, extension: string): string => {
  const cleaned = [...name]
    .filter(isPrintable)
    .join('')
    .replace(UNSAFE_CHARACTERS, '')
    .replace(REPEATED_SPACES, ' ')
    .trim()
    .replace(LEADING_DOTS, '');

  const base = [...cleaned].slice(0, MAX_BASE_LENGTH).join('').trim();

  return `${base.length > 0 ? base : FALLBACK}.${extension}`;
};
