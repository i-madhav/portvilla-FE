import { Chip, Icon } from '@app/shared-components/ui';
import { BETA, HOW, SECTIONS } from '../lib/copy';

/** How it works: three steps on the deep violet ground; the first lists what sign-up starts from. */
export function HowItWorks() {
  return (
    <section id={SECTIONS[2].id} className="pv-stack-card pv-how" data-card data-ground="ink" aria-labelledby="pv-how-title">
      <div className="pv-stack-inner">
        <div className="pv-how-head">
          <div>
            <p className="pv-how-eyebrow"><span className="pv-how-eyebrow-dot" aria-hidden="true" />{HOW.eyebrow}</p>
            <h2 id="pv-how-title" className="pv-landing-title">
              {HOW.title[0]}{' '}<br />{HOW.title[1]}
            </h2>
          </div>
          <p className="pv-how-lede">{HOW.lede}</p>
        </div>
        <ol className="pv-how-steps">
          {HOW.steps.map((step, i) => (
            <li key={step.title}>
              <span className="pv-how-icon" aria-hidden="true"><Icon name={step.icon} size="lg" /></span>
              <b>{step.title}</b>
              <span className="pv-how-body">{step.body}</span>
              {i === 0 ? (
                <ul className="pv-how-sources" aria-label="Starts from">
                  {HOW.sources.map((src) => (
                    <li key={src.label}>
                      {src.label}
                      {src.beta ? <Chip>{BETA}</Chip> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
