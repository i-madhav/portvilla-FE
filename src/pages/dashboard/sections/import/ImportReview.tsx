import { useEffect, useRef, useState } from 'react';
import { Button, CheckboxField, Notice, Tag } from '@shared-components/ui';
import type { ProfileSection } from '@typings/profileApi';
import { publicProfileLabel } from '@app/lib/api';
import { sectionLabel } from '@app/lib/profile/entityCopy';
import type { PlanItem } from '@app/lib/profile/import/plan';
import type { LeftOut } from '@app/lib/profile/import/read';
import { useDashboard } from '../../lib/context';
import { sectionsFor } from '../../lib/knowledgeSections';
import { questionFor } from '../../lib/visitorQuestions';

interface ImportReviewProps {
  items: PlanItem[];
  leftOut: LeftOut[];
  saving: boolean;
  problem: string | null;
  onAdd: (chosen: PlanItem[]) => void;
  onStartAgain: () => void;
}

/**
 * Everything the file holds, under the question it answers, each with where it
 * came from. New things start ticked. A change to something the owner wrote does
 * not: theirs stands until they say otherwise.
 */
export function ImportReview({ items, leftOut, saving, problem, onAdd, onStartAgain }: ImportReviewProps) {
  const { profile } = useDashboard();
  const [chosen, setChosen] = useState<ReadonlySet<string>>(() => new Set(items.filter((item) => item.kind === 'new').map((item) => item.id)));
  const picked = items.filter((item) => chosen.has(item.id));
  const changes = items.filter((item) => item.kind === 'change').length;

  // A team imported into a person's profile still has to be seen to be chosen.
  const order: ProfileSection[] = [...new Set<ProfileSection>([...sectionsFor(profile), ...items.map((item) => item.section)])];

  // The page was swapped under the box they pasted into.
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    top.current?.focus({ preventScroll: true });
    top.current?.closest('main')?.scrollTo(0, 0);
  }, []);

  const set = (ids: string[], on: boolean) => setChosen((current) => {
    const next = new Set(current);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    return next;
  });

  return (
    <div className="pv-import" ref={top} tabIndex={-1}>
      <header className="pv-import-head">
        <h2 className="pv-cover-title">
          {items.length === 0 ? 'Nothing new in there' : `Found ${items.length} ${items.length === 1 ? 'thing' : 'things'} your agent could say`}
        </h2>
        <p className="pv-small">
          {items.length === 0
            ? 'Your agent already knows everything usable in that file.'
            : `Untick anything that is wrong or private.${changes > 0 ? ' Changes to what you already wrote start unticked.' : ''}`}
        </p>
      </header>

      {order.map((section) => {
        const rows = items.filter((item) => item.section === section);
        if (rows.length === 0) return null;
        const ids = rows.map((row) => row.id);
        const all = ids.every((id) => chosen.has(id));
        return (
          <section key={section} className="pv-questions" aria-label={sectionLabel(section, profile.identity.entityType)}>
            <div className="pv-found-head">
              <h3 className="pv-question-ask">{questionFor(profile, section)}</h3>
              {rows.length > 1 ? (
                <CheckboxField label={`All ${rows.length}`} checked={all} onChange={() => set(ids, !all)} aria-label={`All of ${sectionLabel(section, profile.identity.entityType)}`} />
              ) : null}
            </div>
            <ul>
              {rows.map((row) => (
                <li key={row.id}>
                  <label className="pv-found">
                    <input type="checkbox" className="pv-focusable" checked={chosen.has(row.id)} onChange={() => set([row.id], !chosen.has(row.id))} />
                    <span className="pv-question-copy">
                      <span className="pv-found-title">
                        <span className="pv-setting-label">{row.title}</span>
                        {row.kind === 'change' ? <Tag tone="accent">Changes yours</Tag> : null}
                      </span>
                      {row.detail ? <span className="pv-found-detail">{row.detail}</span> : null}
                      {row.now ? <span className="pv-found-now">Now: {row.now}</span> : null}
                    </span>
                    {row.source ? <span className="pv-found-source pv-truncate" title={row.source}>{row.source}</span> : null}
                  </label>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {leftOut.length > 0 ? (
        <section className="pv-questions" aria-label="Left out">
          <div className="pv-found-head"><h3 className="pv-question-ask">Left out, and why</h3></div>
          <ul>
            {leftOut.map((row, index) => (
              <li key={index} className="pv-found">
                <span className="pv-question-copy">
                  <span className="pv-setting-label">{row.name}</span>
                  <span className="pv-found-detail">{row.reason}</span>
                </span>
                <span className="pv-question-section">{sectionLabel(row.section, profile.identity.entityType)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <footer className="pv-import-foot">
        {problem ? <Notice tone="error">{problem}</Notice> : null}
        {items.length > 0 ? (
          <Button variant="primary" loading={saving} disabled={picked.length === 0} onClick={() => onAdd(picked)}>
            {picked.length === 0 ? 'Tick something to add' : `Add ${picked.length} to your agent`}
          </Button>
        ) : null}
        <Button variant="tertiary" disabled={saving} onClick={onStartAgain}>{items.length === 0 ? 'Paste something else' : 'Start again'}</Button>
        <p className="pv-small">
          {profile.visibility === 'private'
            ? 'Your page is private, so nobody sees this yet.'
            : `This goes live on ${publicProfileLabel(profile.username)} straight away.`}
        </p>
      </footer>
    </div>
  );
}
