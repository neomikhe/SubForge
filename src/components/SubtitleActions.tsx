import { useState, type JSX } from 'react';
import { toSafeFilename } from '../core/filename';
import { parseSubtitles, serializeSegments, type SubtitleFormat } from '../core/subtitles';
import type { Segment } from '../core/types';
import { downloadText } from '../lib/download';
import { useEditorStore, useSegments } from '../store/editor-store';

type Props = {
  onImport: (segments: Segment[], fileName: string) => void;
};

const IMPORT_FAILED = 'No se han encontrado subtítulos legibles en ese archivo.';

export const SubtitleActions = ({ onImport }: Props): JSX.Element => {
  const segments = useSegments();
  const project = useEditorStore((state) => state.project);
  const [error, setError] = useState<string | null>(null);

  const exportAs = (format: SubtitleFormat): void => {
    const filename = toSafeFilename(project?.name ?? 'subtitulos', format);
    downloadText(filename, serializeSegments(segments, format));
  };

  const importFrom = async (file: File): Promise<void> => {
    const parsed = parseSubtitles(await file.text());
    if (parsed.length === 0) {
      setError(IMPORT_FAILED);
      return;
    }

    setError(null);
    onImport(parsed, file.name);
  };

  return (
    <section className="panel subtitle-actions">
      <div className="toolbar-actions">
        <button
          type="button"
          disabled={segments.length === 0}
          onClick={() => {
            exportAs('srt');
          }}
        >
          Exportar SRT
        </button>
        <button
          type="button"
          disabled={segments.length === 0}
          onClick={() => {
            exportAs('vtt');
          }}
        >
          Exportar VTT
        </button>

        <label className="import-button">
          <span>Importar SRT o VTT</span>
          <input
            type="file"
            accept=".srt,.vtt,text/plain"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importFrom(file);
              event.target.value = '';
            }}
          />
        </label>
      </div>

      {error !== null && <p className="error">{error}</p>}
    </section>
  );
};
