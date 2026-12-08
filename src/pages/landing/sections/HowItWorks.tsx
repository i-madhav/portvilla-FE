import { Icon } from '@app/shared-components/ui';
import { HOW, SECTIONS } from '../lib/copy';

/** How it works: three steps on the deep violet ground. */
export function HowItWorks() {
  return (
    <section id={SECTIONS[2].id} className="pv-how" data-ground="ink" aria-labelledby="pv-how-title">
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
        {HOW.steps.map((step) => (
          <li key={step.title}>
            <span className="pv-how-icon" aria-hidden="true"><Icon name={step.icon} size="lg" /></span>
            <b>{step.title}</b>
            <span>{step.body}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
