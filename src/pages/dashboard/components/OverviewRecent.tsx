import type { SessionActivityDto } from '@typings/profileApi';
import { ROUTES } from '@routes/index';
import { ButtonLink, Panel, Tag, type TagTone } from '@shared-components/ui';
import { formatDateTime, formatDuration } from '@app/lib/format';

type Session = SessionActivityDto['recent'][number];

const STATUS: Record<Session['status'], { label: string; tone: TagTone }> = {
  active: { label: 'In progress', tone: 'live' },
  ended: { label: 'Ended', tone: 'neutral' },
  pending: { label: 'Not started', tone: 'neutral' },
};

/** Every call, also ones that were not kept, so rows do not act clickable: the words are on Conversations. */
export function OverviewRecent({ recent }: { recent: Session[] }) {
  return (
    <Panel as="section" padded={false} aria-labelledby="pv-overview-recent-title">
      <div className="pv-overview-head">
        <h2 className="pv-h3" id="pv-overview-recent-title">Recent conversations</h2>
        <ButtonLink size="sm" iconEnd="arrow-right" to={ROUTES.CONVERSATIONS}>Read them</ButtonLink>
      </div>
      {recent.length === 0 ? (
        <p className="pv-small pv-overview-rest">None to list.</p>
      ) : (
        <table className="pv-table pv-overview-table" aria-labelledby="pv-overview-recent-title">
          <thead>
            <tr>
              <th scope="col">Started</th>
              <th scope="col">Who</th>
              <th scope="col" className="pv-num">Length</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((session) => (
              <tr key={session.id}>
                <th scope="row">{formatDateTime(session.startedAt)}</th>
                <td>{session.type === 'guest' ? 'Visitor' : 'Signed-in user'}</td>
                <td className="pv-num">{formatDuration(session.durationSec)}</td>
                <td><Tag tone={STATUS[session.status].tone}>{STATUS[session.status].label}</Tag></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}
