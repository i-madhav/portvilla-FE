import { ButtonLink, Chip } from '@app/shared-components/ui';
import { ValleyScene } from '../components/ValleyScene';
import { BETA, DAWN, SECTIONS } from '../lib/copy';

/**
 * Your dashboard: the valley at dawn, one sample dashboard widget and the loop
 * it closes. Three zones on a wide screen, two columns over a step track on a
 * tablet, one column on a phone (landing.css). Phase 2, tagged.
 */
export function DawnBand() {
  return (
    <section id={SECTIONS[1].id} className="pv-stack-card pv-dawn" data-card data-ground="ink" aria-labelledby="pv-dawn-title">
      <ValleyScene p={0.16} />
      <div className="pv-dawn-shade" aria-hidden="true" />
      <div className="pv-stack-inner pv-dawn-grid">
        <div className="pv-dawn-top">
          <Chip>{BETA}</Chip>
          <h2 id="pv-dawn-title" className="pv-landing-title">{DAWN.title}</h2>
        </div>

        <div className="pv-dawn-body">
          <p className="pv-landing-lede">{DAWN.body}</p>
          <ButtonLink to="/dashboard" size="lg" iconEnd="arrow-right">{DAWN.cta}</ButtonLink>
        </div>

        <div className="pv-dawn-widget">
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
          <div className="pv-dawn-row">
            <span className="pv-card-meta">{DAWN.week.label}</span>
            <b className="pv-dawn-week pv-tabular">{DAWN.week.value}</b>
          </div>
          <div className="pv-dawn-row">
            <span>{DAWN.gap.q}</span>
            <span className="pv-card-action">{DAWN.gap.action}</span>
          </div>
        </div>

        <ol className="pv-dawn-steps">
          {DAWN.steps.map((step) => <li key={step}><span>{step}</span></li>)}
        </ol>
      </div>
    </section>
  );
}
