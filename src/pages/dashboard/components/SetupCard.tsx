import { useState } from 'react';
import { Icon, ProgressRing, SpectrumFrame } from '@shared-components/ui';
import type { Completeness } from '../hooks/useProfileCompleteness';
import type { KnowledgeSectionId } from '../lib/knowledgeSections';
import { Starburst } from './Starburst';

interface SetupCardProps {
  completeness: Completeness;
  onOpen: (section: KnowledgeSectionId) => void;
}

/**
 * The one ink card on the Overview: the readiness checklist, with the open
 * step in citron so the eye finds it first. Each row opens the knowledge
 * section that completes it.
 *
 * Only the open steps are listed; finished ones fold behind a toggle. At six
 * of seven done, six struck-through rows were the card's loudest content and
 * pushed the one step that mattered into the middle of the list.
 */
export function SetupCard({ completeness, onOpen }: SetupCardProps) {
  const { items, done, total } = completeness;
  const complete = done === total;
  const [showDone, setShowDone] = useState(false);
  const listed = items.map((item, index) => ({ item, number: index + 1 })).filter(({ item }) => showDone || !item.done);

  return (
    <SpectrumFrame>
      <div className="pv-setup" data-ground="ink">
        <Starburst />
        <div className="pv-setup-head">
          <p className="pv-eyebrow">{complete ? 'Setup complete' : 'Finish setup'}</p>
          <p className="pv-setup-progress">
            <span className="pv-tabular">{done}/{total} done</span>
            <ProgressRing done={done} total={total} />
          </p>
        </div>

        {complete && !showDone ? (
          <p className="pv-setup-done-note">Everything your agent needs is saved. Keep it current as your work changes.</p>
        ) : null}

        <ol className="pv-setup-list" id="pv-setup-list">
          {listed.map(({ item, number }) => (
            <li key={item.id} value={number}>
              <button
                type="button"
                className="pv-setup-row pv-focusable"
                data-done={item.done ? 'true' : 'false'}
                disabled={item.done}
                title={item.done ? undefined : item.rationale}
                onClick={() => onOpen(item.target)}
              >
                <span className="pv-setup-check" aria-hidden="true">
                  <Icon name={item.done ? 'check' : 'spark'} size="sm" />
                </span>
                <span className="pv-setup-label">
                  <span className="pv-tabular">{number}. </span>{item.label}
                </span>
                <span className="pv-sr">{item.done ? '— done' : `— not done yet. ${item.rationale}`}</span>
                {item.done ? null : <Icon name="arrow-right" className="pv-setup-chevron" />}
              </button>
            </li>
          ))}
        </ol>

        {done > 0 ? (
          <button
            type="button"
            className="pv-setup-toggle pv-focusable"
            aria-expanded={showDone}
            aria-controls="pv-setup-list"
            onClick={() => setShowDone((open) => !open)}
          >
            <Icon name="chevron-down" size="sm" />
            {showDone ? 'Hide completed steps' : `Show ${done} completed ${done === 1 ? 'step' : 'steps'}`}
          </button>
        ) : null}
      </div>
    </SpectrumFrame>
  );
}
