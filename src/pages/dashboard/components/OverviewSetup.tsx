import { Icon, Meter, Panel } from '@shared-components/ui';
import type { Completeness } from '../hooks/useProfileCompleteness';
import type { KnowledgeSectionId } from '../lib/knowledgeSections';

const SHOWN = 3;

interface OverviewSetupProps {
  completeness: Completeness;
  onOpen: (section: KnowledgeSectionId) => void;
}

/** The few most useful things still missing, each opening the page that fixes it. */
export function OverviewSetup({ completeness, onOpen }: OverviewSetupProps) {
  const { items, done, total } = completeness;
  const open = items.filter((item) => !item.done).sort((a, b) => b.weight - a.weight);
  const rest = open.length - SHOWN;

  return (
    <Panel as="section" padded={false} className="pv-overview-setup" aria-labelledby="pv-overview-setup-title">
      <div className="pv-overview-head">
        <h2 className="pv-h3" id="pv-overview-setup-title">Finish setup</h2>
        <span className="pv-small pv-tabular">{done} of {total} done</span>
      </div>
      <div className="pv-overview-meter"><Meter value={done / total} label="Setup progress" /></div>
      <ul>
        {open.slice(0, SHOWN).map((item) => (
          <li key={item.id}>
            <button type="button" className="pv-overview-task pv-focusable" onClick={() => onOpen(item.target)}>
              <span>
                <span className="pv-overview-task-label">{item.label}</span>
                <span className="pv-small">{item.rationale}</span>
              </span>
              <Icon name="arrow-right" size="sm" />
            </button>
          </li>
        ))}
      </ul>
      {rest > 0 ? <p className="pv-small pv-overview-rest">{rest} more after these.</p> : null}
    </Panel>
  );
}
