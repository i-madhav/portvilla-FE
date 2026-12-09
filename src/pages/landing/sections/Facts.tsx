import { FACTS, SECTIONS, STATEMENT } from '../lib/copy';

/** One sentence in two tones, then the facts, ending with how a conversation is handled (the header's Privacy link lands here). */
export function Facts() {
  return (
    <section id={SECTIONS[3].id} className="pv-stack-card pv-facts" data-card aria-labelledby="pv-facts-title">
      <div className="pv-stack-inner">
        <p className="pv-statement">
          {STATEMENT[0]} <span>{STATEMENT[1]}</span>
        </p>
        <h2 id="pv-facts-title" className="pv-sr">{SECTIONS[3].label}</h2>
        <div className="pv-facts-foot">
          <ul className="pv-facts-list">
            {FACTS.numbers.map((fact) => (
              <li key={fact.label} className="pv-fact">
                <span className="pv-fact-value">{fact.value}</span>
                <span className="pv-fact-label">{fact.label}</span>
              </li>
            ))}
          </ul>
          <figure className="pv-fact-quote">
            <blockquote>{FACTS.quote}</blockquote>
            <figcaption>{FACTS.source}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
