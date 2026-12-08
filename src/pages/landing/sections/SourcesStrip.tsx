import { Chip, Icon } from '@app/shared-components/ui';
import { BETA, SOURCES } from '../lib/copy';

/** What sign-up starts from, under the hero. */
export function SourcesStrip() {
  return (
    <section className="pv-sources" aria-labelledby="pv-sources-title">
      <h2 id="pv-sources-title" className="pv-sources-title">{SOURCES.title}</h2>
      <ul className="pv-sources-list">
        {SOURCES.items.map((item) => (
          <li key={item.label} className="pv-sources-item">
            <Icon name={item.icon} size="lg" />
            <span>{item.label}</span>
            {item.beta ? <Chip>{BETA}</Chip> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
