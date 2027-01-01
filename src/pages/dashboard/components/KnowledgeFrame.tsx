import type { ReactNode } from 'react';
import { ButtonLink, Icon } from '@shared-components/ui';
import type { ProfileSection } from '@typings/profileApi';
import { ROUTES } from '@routes/index';
import { useDashboard } from '../lib/context';
import { coverageOf } from '../lib/knowledgeChecks';
import { knownFor, questionFor } from '../lib/visitorQuestions';

/**
 * Around every section: the question a visitor will ask, and what the agent has
 * to answer it with, updating as the owner types. What is written below is the
 * answer; this is where they see it land. The way on is the next question.
 */
export function KnowledgeFrame({ section, children }: { section: ProfileSection; children: ReactNode }) {
  const { profile } = useDashboard();
  const coverage = coverageOf(profile);
  const at = coverage.findIndex((row) => row.section === section);
  const { state, next } = coverage[at];
  const known = knownFor(profile, section);
  const following = coverage[at + 1];

  return (
    <div className="pv-view pv-knows">
      <section className="pv-ask" data-ground="ink" data-state={state} aria-label="What a visitor asks">
        <div className="pv-ask-line">
          <p className="pv-ask-who">A visitor asks</p>
          <h2 className="pv-ask-question">{questionFor(profile, section)}</h2>
        </div>
        <div className="pv-ask-line">
          <p className="pv-ask-who">Your agent knows</p>
          {known
            ? <p className="pv-ask-known">{known}</p>
            : <p className="pv-ask-known" data-empty="true">Nothing yet. It will say it doesn’t know.</p>}
          {next && known ? (
            <p className="pv-ask-next"><Icon name="plus" size="sm" /><span><b>{next.label}.</b> {next.rationale}</span></p>
          ) : null}
        </div>
      </section>

      {children}

      <nav className="pv-knows-on" aria-label="Next question">
        {following ? (
          <ButtonLink variant="tertiary" iconEnd="arrow-right" to={`${ROUTES.KNOWLEDGE}/${following.section}`}>
            Next: {questionFor(profile, following.section)}
          </ButtonLink>
        ) : (
          <ButtonLink variant="tertiary" iconEnd="arrow-right" to={ROUTES.KNOWLEDGE}>See everything your agent knows</ButtonLink>
        )}
      </nav>
    </div>
  );
}
