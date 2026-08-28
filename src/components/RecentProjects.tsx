import { useEffect, useState, type JSX } from 'react';
import type { ProjectSummary } from '../core/project';
import { formatTimecode } from '../core/time';
import { deleteProject, listProjects, loadProject } from '../lib/project-storage';
import { useEditorStore } from '../store/editor-store';

export const RecentProjects = (): JSX.Element | null => {
  const openProject = useEditorStore((state) => state.openProject);
  const [summaries, setSummaries] = useState<ProjectSummary[]>([]);
  const [failed, setFailed] = useState(false);

  const refresh = (): void => {
    listProjects()
      .then(setSummaries)
      .catch(() => {
        setFailed(true);
      });
  };

  useEffect(refresh, []);

  const open = (id: string): void => {
    loadProject(id)
      .then((project) => {
        if (project) openProject(project);
      })
      .catch(() => {
        setFailed(true);
      });
  };

  const remove = (id: string): void => {
    deleteProject(id)
      .then(refresh)
      .catch(() => {
        setFailed(true);
      });
  };

  if (failed) return <p className="muted">Este navegador no permite guardar proyectos.</p>;
  if (summaries.length === 0) return null;

  return (
    <section className="panel">
      <strong>Proyectos recientes</strong>
      <ul className="projects">
        {summaries.map((summary) => (
          <li key={summary.id}>
            <button
              type="button"
              className="project-open"
              onClick={() => {
                open(summary.id);
              }}
            >
              <span>{summary.name}</span>
              <span className="muted">
                {summary.segmentCount.toString()} segmentos · {formatTimecode(summary.durationS)}
              </span>
            </button>
            <button
              type="button"
              aria-label={`Borrar ${summary.name}`}
              onClick={() => {
                remove(summary.id);
              }}
            >
              Borrar
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
