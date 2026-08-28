import { useState, type DragEvent, type JSX } from 'react';
import { ACCEPTED_EXTENSIONS } from '../core/media-file';

type Props = {
  disabled: boolean;
  needsMedia: boolean;
  onSelect: (file: File) => void;
};

const ACCEPT_ATTRIBUTE = ACCEPTED_EXTENSIONS.map((extension) => `.${extension}`).join(',');

export const MediaDropZone = ({ disabled, needsMedia, onSelect }: Props): JSX.Element => {
  const [isHovered, setIsHovered] = useState(false);

  const handleDrop = (event: DragEvent<HTMLLabelElement>): void => {
    event.preventDefault();
    setIsHovered(false);
    if (disabled) return;

    const file = event.dataTransfer.files[0];
    if (file) onSelect(file);
  };

  return (
    <label
      className={`dropzone${isHovered ? ' is-hovered' : ''}${disabled ? ' is-disabled' : ''}`}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setIsHovered(true);
      }}
      onDragLeave={() => {
        setIsHovered(false);
      }}
      onDrop={handleDrop}
    >
      <strong>
        {needsMedia
          ? 'Añade el archivo original para reproducirlo'
          : 'Arrastra tu audio o video aquí'}
      </strong>
      <span className="muted">
        {needsMedia
          ? 'Se reproducirá junto a los subtítulos guardados, sin volver a transcribir'
          : 'o pulsa para elegir un archivo · nada se sube a ningún servidor'}
      </span>
      <input
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onSelect(file);
        }}
      />
    </label>
  );
};
