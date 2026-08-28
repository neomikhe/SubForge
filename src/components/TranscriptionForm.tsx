import type { JSX } from 'react';
import type { TranscriptionLanguage, WhisperModelId } from '../core/whisper-protocol';

type Props = {
  model: WhisperModelId;
  language: TranscriptionLanguage;
  disabled: boolean;
  onModelChange: (model: WhisperModelId) => void;
  onLanguageChange: (language: TranscriptionLanguage) => void;
};

const parseModel = (value: string): WhisperModelId => {
  if (value === 'base') return 'base';
  if (value === 'small') return 'small';
  return 'tiny';
};

const parseLanguage = (value: string): TranscriptionLanguage =>
  value === 'english' ? 'english' : 'spanish';

export const TranscriptionForm = ({
  model,
  language,
  disabled,
  onModelChange,
  onLanguageChange,
}: Props): JSX.Element => (
  <section className="panel">
    <div className="field-row">
      <label className="field">
        <span>Modelo</span>
        <select
          value={model}
          disabled={disabled}
          onChange={(event) => {
            onModelChange(parseModel(event.target.value));
          }}
        >
          <option value="tiny">Whisper tiny — el más rápido</option>
          <option value="base">Whisper base — equilibrado</option>
          <option value="small">Whisper small — el más preciso</option>
        </select>
      </label>

      <label className="field">
        <span>Idioma</span>
        <select
          value={language}
          disabled={disabled}
          onChange={(event) => {
            onLanguageChange(parseLanguage(event.target.value));
          }}
        >
          <option value="spanish">Español</option>
          <option value="english">Inglés</option>
        </select>
      </label>
    </div>
  </section>
);
