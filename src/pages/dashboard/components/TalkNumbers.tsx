import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { ConversationSummaryDto, DayRange } from '@typings/conversationApi';
import { ROUTES } from '@routes/index';
import { Icon, Segmented, Skeleton } from '@shared-components/ui';

const RANGES = [
  { value: '7', label: '7 days' },
  { value: '14', label: '14 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
] as const;

interface TalkNumbersProps {
  days: DayRange;
  onDays: (days: DayRange) => void;
  summary: ConversationSummaryDto | undefined;
  agent: string;
  hasBookingPage: boolean;
}

/** The four numbers an owner acts on, in words that need no explaining. */
export function TalkNumbers({ days, onDays, summary, agent, hasBookingPage }: TalkNumbersProps) {
  return (
    <section className="pv-numbers" aria-labelledby="pv-numbers-title">
      <div className="pv-numbers-head">
        <h2 className="pv-h3" id="pv-numbers-title">Last {days} days</h2>
        <Segmented label="How far back" options={RANGES} value={String(days) as (typeof RANGES)[number]['value']} onChange={(next) => onDays(Number(next) as DayRange)} />
      </div>
      {summary ? (
        <ul className="pv-numbers-cards">
          <Card value={summary.talks} label={`${summary.talks === 1 ? 'person' : 'people'} talked to ${agent}`} note={compared(summary.talks, summary.talksBefore, days)} />
          <Card
            value={summary.answeredAll}
            of={summary.asked}
            label="got every answer"
            note={summary.asked === 0 ? 'Nobody has asked anything yet' : missedNote(summary.asked - summary.answeredAll, agent)}
          />
          {hasBookingPage ? (
            <Card value={summary.booked} label="opened your booking page" note={compared(summary.booked, summary.bookedBefore, days)} />
          ) : (
            <Card value="—" label="No booking page yet" note={<CardLink to={`${ROUTES.KNOWLEDGE}/social`}>Add one</CardLink>} />
          )}
          <Card
            value={summary.waiting}
            label={summary.waiting === 1 ? 'question needs your answer' : 'questions need your answer'}
            note={summary.waiting > 0 ? <CardLink to={ROUTES.QUESTIONS}>Answer {summary.waiting === 1 ? 'it' : 'them'}</CardLink> : 'You are all caught up'}
            act={summary.waiting > 0}
          />
        </ul>
      ) : (
        <div className="pv-numbers-cards" aria-hidden="true">{RANGES.map(({ value }) => <Skeleton key={value} height={112} />)}</div>
      )}
    </section>
  );
}

function compared(now: number, before: number, days: number): string {
  if (now === before) return `The same as the ${days} days before`;
  return `${Math.abs(now - before)} ${now > before ? 'more' : 'fewer'} than the ${days} days before`;
}

function missedNote(missed: number, agent: string): string {
  return missed === 0 ? `${agent} knew every answer` : `${agent} didn’t know something for ${missed}`;
}

function Card({ value, of, label, note, act = false }: { value: number | string; of?: number; label: string; note: ReactNode; act?: boolean }) {
  return (
    <li className="pv-number" data-act={act || undefined}>
      <p className="pv-number-value">{value}{of ? <span className="pv-number-of"> of {of}</span> : null}</p>
      <p className="pv-number-label">{label}</p>
      <p className="pv-number-note">{note}</p>
    </li>
  );
}

function CardLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link className="pv-link pv-focusable pv-number-link" to={to}>{children}<Icon name="arrow-right" size="sm" /></Link>;
}
