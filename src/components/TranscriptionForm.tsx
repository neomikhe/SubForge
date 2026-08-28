import type { JSX } from 'react';
import type { TranscriptionLanguage, WhisperModelId } from '../core/whisper-protocol';

type Props = {
  model: WhisperModelId;
  language: TranscriptionLanguage;
  disabled: boolean;
  onModelChange: (model: WhisperModelId) => void;
  onLanguageChange: (language: TranscriptionLanguage) => void;
  onFileSelect: (file: File) => void;
};

const parseModel = (value: string): WhisperModelId => (value === 'base' ? 'base' : 'tiny');

const parseLanguage = (value: string): TranscriptionLanguage =>
  value === 'english' ? 'english' : 'spanish';

export const TranscriptionForm = ({
  model,
  language,
  disabled,
  onModelChange,
  onLanguageChange,
  onFileSelect,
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
          <option value="tiny">Whisper tiny — más rápido</option>
          <option value="base">Whisper base — más preciso</option>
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

    <label className="field">
      <span>Audio o video</span>
      <input
        type="file"
        accept="audio/*,video/*"
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFileSelect(file);
        }}
      />
    </label>
  </section>
);
