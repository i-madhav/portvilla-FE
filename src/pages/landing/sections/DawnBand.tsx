import { ButtonLink, Chip } from '@app/shared-components/ui';
import { ValleyScene } from '../components/ValleyScene';
import { BETA, DAWN, SECTIONS } from '../lib/copy';

/** Your dashboard: the valley at dawn, a sample dashboard and the loop it closes. Phase 2, tagged. */
export function DawnBand() {
  return (
    <section id={SECTIONS[1].id} className="pv-dawn" data-ground="ink" aria-labelledby="pv-dawn-title">
      <ValleyScene p={0.16} />
      <div className="pv-dawn-shade" aria-hidden="true" />
      <div className="pv-dawn-grid">
        <div className="pv-dawn-text">
          <Chip>{BETA}</Chip>
          <h2 id="pv-dawn-title" className="pv-landing-title">{DAWN.title}</h2>
          <p className="pv-landing-lede">{DAWN.body}</p>
          <ButtonLink to="/dashboard" size="lg" iconEnd="arrow-right">{DAWN.cta}</ButtonLink>
        </div>

        <div className="pv-dawn-cards">
          <div className="pv-dawn-card pv-dawn-card-row">
            <span className="pv-card-meta">{DAWN.week.label}</span>
            <b className="pv-dawn-week pv-tabular">{DAWN.week.value}</b>
          </div>
          <div className="pv-dawn-card">
            <div className="pv-card-head">
              <b>{DAWN.overview.title}</b>
              <span className="pv-card-sample">{DAWN.overview.note}</span>
            </div>
            <dl className="pv-dawn-metrics">
              {DAWN.overview.metrics.map((m) => (
                <div key={m.label}>
                  <dt>{m.label}</dt>
                  <dd className="pv-tabular">{m.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="pv-dawn-card pv-dawn-card-row">
            <span>{DAWN.gap.q}</span>
            <span className="pv-card-action">{DAWN.gap.action}</span>
          </div>
        </div>

        <ol className="pv-dawn-steps">
          {DAWN.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </div>
    </section>
  );
}
