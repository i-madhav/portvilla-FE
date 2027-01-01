import { Link } from 'react-router-dom';
import { Icon, type IconName } from '@shared-components/ui';
import { ROUTES } from '@routes/index';
import { sectionLabel } from '@app/lib/profile/entityCopy';
import { useDashboard } from '../lib/context';
import { coverageOf, type AnswerState, type SectionCoverage } from '../lib/knowledgeChecks';
import { entryCount, groupsFor } from '../lib/knowledgeSections';
import { knownFor, questionFor } from '../lib/visitorQuestions';

const STATE_LABELS: Record<AnswerState, string> = { none: 'No answer yet', some: 'Could say more', full: 'Covered' };

/** Everything the agent knows, laid out as what visitors ask, with the gaps in plain sight. */
export function KnowledgeHomeView() {
  const { profile } = useDashboard();
  const coverage = coverageOf(profile);
  const answered = coverage.filter((row) => row.state !== 'none').length;
  const bySection = new Map(coverage.map((row) => [row.section, row]));

  return (
    <div className="pv-view pv-knows">
      <section className="pv-cover" aria-labelledby="pv-cover-title">
        <div className="pv-cover-copy">
          <h2 className="pv-cover-title" id="pv-cover-title">
            Your agent can answer {answered} of {coverage.length} questions
          </h2>
          <p className="pv-small">These are what visitors ask. Everything it says comes from what you write here.</p>
          <ol className="pv-cover-bar" aria-hidden="true">
            {coverage.map((row) => <li key={row.section} data-state={row.state} />)}
          </ol>
          <p className="pv-cover-key" aria-hidden="true">
            {(['full', 'some', 'none'] as const).map((state) => (
              <span key={state} data-state={state}>{coverage.filter((row) => row.state === state).length} {STATE_LABELS[state].toLowerCase()}</span>
            ))}
          </p>
        </div>
        <div className="pv-cover-ways">
          <FasterWay to={`${ROUTES.KNOWLEDGE}/import`} icon="terminal" title="Fill from your code" detail="Your coding assistant reads the project and writes it up. You choose what to keep." />
          <FasterWay to={`${ROUTES.KNOWLEDGE}/preview`} state={{ draft: true }} icon="spark" title="Draft from a description" detail="Write a few paragraphs. We sort them into the right places." />
        </div>
      </section>

      {groupsFor(profile).map((group) => (
        <section key={group.title} className="pv-questions" aria-label={group.title}>
          <h3 className="pv-questions-title">{group.title}</h3>
          <ul>
            {group.sections.map((section) => <Question key={section} row={bySection.get(section)!} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}

function FasterWay({ to, state, icon, title, detail }: { to: string; state?: unknown; icon: IconName; title: string; detail: string }) {
  return (
    <Link className="pv-way pv-focusable" to={to} state={state}>
      <Icon name={icon} size="lg" />
      <span>
        <span className="pv-way-title">{title}</span>
        <span className="pv-small">{detail}</span>
      </span>
      <Icon name="arrow-right" size="sm" />
    </Link>
  );
}

function Question({ row: { section, state, next } }: { row: SectionCoverage }) {
  const { profile } = useDashboard();
  const count = entryCount(profile, section);

  return (
    <li>
      <Link className="pv-question pv-focusable" data-state={state} to={`${ROUTES.KNOWLEDGE}/${section}`}>
        <span className="pv-question-mark" role="img" aria-label={STATE_LABELS[state]} title={STATE_LABELS[state]}>
          {state === 'none' ? null : <Icon name={state === 'full' ? 'check' : 'minus'} size="sm" />}
        </span>
        <span className="pv-question-copy">
          <span className="pv-question-ask">{questionFor(profile, section)}</span>
          <span className="pv-question-known">{knownFor(profile, section) || next?.rationale}</span>
        </span>
        <span className="pv-question-side">
          <span className="pv-question-section">
            {sectionLabel(section, profile.identity.entityType)}{count ? <span className="pv-tabular"> {count}</span> : null}
          </span>
          {next ? <span className="pv-question-next">{next.label}</span> : null}
        </span>
        <Icon name="chevron-right" size="sm" />
      </Link>
    </li>
  );
}
