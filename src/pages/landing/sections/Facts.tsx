import { FACTS, SECTIONS } from '../lib/copy';

/** Facts, ending with how a conversation is handled (the header's Privacy link lands here). */
export function Facts() {
  return (
    <section id={SECTIONS[3].id} className="pv-facts" aria-labelledby="pv-facts-title">
      <h2 id="pv-facts-title" className="pv-sr">{SECTIONS[3].label}</h2>
      <ul className="pv-facts-list">
        {FACTS.numbers.map((fact) => (
          <li key={fact.label} className="pv-fact">
            <span className="pv-fact-value">{fact.value}</span>
            <span className="pv-fact-label">{fact.label}</span>
          </li>
        ))}
        <li className="pv-fact">
          <span className="pv-fact-value">
            {FACTS.zero.value}
            <span className="pv-fact-unit">{FACTS.zero.label}</span>
          </span>
          <figure className="pv-fact-quote">
            <blockquote>{FACTS.quote}</blockquote>
            <figcaption>{FACTS.source}</figcaption>
          </figure>
        </li>
      </ul>
    </section>
  );
}
