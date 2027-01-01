import { Link } from 'react-router-dom';
import type { ConversationListItemDto } from '@typings/conversationApi';
import { ROUTES } from '@routes/index';
import { Button } from '@shared-components/ui';
import { formatWhen } from '@app/lib/format';
import { talkTitle } from '../lib/talks';

interface TalkListProps {
  items: ConversationListItemDto[];
  /** The one on the right, when none was picked. */
  shownId: string | null;
  more: { has: boolean; loading: boolean; load: () => void };
}

export function TalkList({ items, shownId, more }: TalkListProps) {
  return (
    <>
      <ul className="pv-pick">
        {items.map((talk) => (
          <li key={talk.id}>
            <Link className="pv-pick-item pv-focusable" aria-current={talk.id === shownId ? 'true' : undefined} to={`${ROUTES.CONVERSATIONS}/${talk.id}`}>
              <span className="pv-pick-title">{talkTitle(talk.opening)}</span>
              <span className="pv-pick-note">
                {formatWhen(talk.startedAt)}
                {talk.waiting ? <strong className="pv-pick-flag">Needs your answer</strong> : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {more.has ? (
        <div className="pv-pick-more"><Button fullWidth loading={more.loading} onClick={more.load}>Show older</Button></div>
      ) : null}
    </>
  );
}
