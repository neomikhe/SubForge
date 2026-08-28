import type { JSX } from 'react';

const STEPS = [
  {
    title: 'Elige tu archivo',
    detail: 'Arrastra un audio o un video. Se abre en tu navegador y no se sube a ningún sitio.',
  },
  {
    title: 'Deja que lo transcriba',
    detail: 'La primera vez se descarga el modelo. Después funciona incluso sin conexión.',
  },
  {
    title: 'Corrige y exporta',
    detail: 'Ajusta el texto y los tiempos sobre el video, y descarga los subtítulos en SRT o VTT.',
  },
] as const;

export const Onboarding = (): JSX.Element => (
  <section className="panel onboarding">
    <strong>Cómo funciona</strong>
    <ol className="steps">
      {STEPS.map((step, index) => (
        <li key={step.title}>
          <span className="step-number">{(index + 1).toString()}</span>
          <div>
            <strong>{step.title}</strong>
            <p className="muted">{step.detail}</p>
          </div>
        </li>
      ))}
    </ol>
    <p className="muted">
      ¿Ya tienes subtítulos? Impórtalos en SRT o VTT y edítalos sin transcribir nada.
    </p>
  </section>
);
