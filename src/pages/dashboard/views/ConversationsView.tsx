import { useDeferredValue, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { DayRange } from '@typings/conversationApi';
import { ROUTES } from '@routes/index';
import { useConversation, useConversationSummary, useConversations, useDeleteConversation } from '@api-hooks/conversation/useConversationHooks';
import { Button, ButtonLink, EmptyState, ErrorState, Notice, SearchInput, Segmented, Skeleton } from '@shared-components/ui';
import { isApiError } from '@app/lib/api';
import { useMediaQuery } from '@app/hooks/useMediaQuery';
import { useToast } from '@app/providers/toast';
import { TalkDetail } from '../components/TalkDetail';
import { TalkList } from '../components/TalkList';
import { TalkNumbers } from '../components/TalkNumbers';
import { TwoPane } from '../components/TwoPane';
import { useDashboard } from '../lib/context';
import { ONE_PANE } from '../lib/layout';

import '../talks.css';

const SHOW = [{ value: 'all', label: 'All' }, { value: 'waiting', label: 'Needs your answer' }] as const;

/** What people said to the agent. Pick one on the left, read it on the right. */
export function ConversationsView() {
  const { profile } = useDashboard();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { talkId = null } = useParams();
  const onePane = useMediaQuery(ONE_PANE);
  const [days, setDays] = useState<DayRange>(14);
  const [show, setShow] = useState<(typeof SHOW)[number]['value']>('all');
  const [typed, setTyped] = useState('');
  const search = useDeferredValue(typed.trim());

  const agent = profile.agentPersona.agentName;
  const keeps = profile.agentPersona.keepConversations;
  const summary = useConversationSummary(days);
  const talks = useConversations({ days, waiting: show === 'waiting', search });
  const items = talks.data?.pages.flatMap((page) => page.items) ?? [];
  // Beside the list there is always one open; on its own page, only the one that was picked.
  const shownId = talkId ?? (onePane ? null : items[0]?.id ?? null);
  const talk = useConversation(shownId);
  const remove = useDeleteConversation();

  const back = () => navigate(ROUTES.CONVERSATIONS);
  const discard = (id: string) => remove.mutate(id, {
    onSuccess: () => { back(); showToast({ type: 'info', title: 'Conversation deleted', message: '' }); },
    onError: (error) => showToast({ type: 'error', title: 'Couldn’t delete it', message: error.message }),
  });

  const filtered = show === 'waiting' || search !== '';
  const none = talks.data && items.length === 0;

  return (
    <div className="pv-talks">
      <div className="pv-talks-top" data-hide={talkId ? 'narrow' : undefined}>
        {keeps ? null : (
          <Notice>
            New conversations are not being saved. <ButtonLink size="sm" to={`${ROUTES.AGENT}/behaviour`}>Change this</ButtonLink>
          </Notice>
        )}
        <TalkNumbers days={days} onDays={setDays} summary={summary.data} agent={agent} hasBookingPage={Boolean(profile.social.calendarUrl)} />
      </div>

      {talks.isError ? (
        <div className="pv-talks-alone">
          <ErrorState title="Conversations didn’t load" reason="They are safe. Check your connection and try again." onRetry={() => void talks.refetch()} retrying={talks.isFetching} />
        </div>
      ) : none && !filtered && !talkId ? (
        <div className="pv-talks-alone">
          <EmptyState
            icon="messages"
            title={days === 90 ? 'No conversations yet' : `No conversations in the last ${days} days`}
            reason={days === 90 ? `When someone talks to ${agent}, you can read it here. Share your link to get the first one.` : 'Look further back, or share your link to get a new one.'}
            action={days === 90
              ? <ButtonLink variant="primary" to={ROUTES.OVERVIEW}>Go to your link</ButtonLink>
              : <Button onClick={() => setDays(90)}>Show the last 90 days</Button>}
          />
        </div>
      ) : (
        <TwoPane
          label="Conversations"
          open={talkId !== null}
          backLabel="All conversations"
          onBack={back}
          list={
            <>
              <div className="pv-two-tools">
                <Segmented label="Which conversations" options={SHOW} value={show} onChange={setShow} />
                <SearchInput label="Search what was said" placeholder="Search what was said" value={typed} maxLength={80} onChange={(event) => setTyped(event.target.value)} />
              </div>
              {!talks.data ? <Skeleton height={320} /> : none ? (
                <p className="pv-two-none">{search ? `Nobody said “${search}” in the last ${days} days.` : 'Nothing here needs your answer.'}</p>
              ) : (
                <TalkList items={items} shownId={shownId} more={{ has: talks.hasNextPage, loading: talks.isFetchingNextPage, load: () => void talks.fetchNextPage() }} />
              )}
            </>
          }
        >
          {talk.data ? (
            // Opened afresh for each one, so it starts at the top.
            <TalkDetail key={talk.data.id} talk={talk.data} agent={agent} deleting={remove.isPending} onDelete={() => discard(talk.data.id)} />
          ) : talk.isError ? (
            <div className="pv-read">
              {isApiError(talk.error) && talk.error.status === 404
                ? <EmptyState icon="messages" title="That conversation is gone" reason="Conversations are deleted after 90 days, or when you delete them." action={<Button onClick={back}>See the others</Button>} />
                : <ErrorState title="It didn’t load" reason="Check your connection and try again." onRetry={() => void talk.refetch()} retrying={talk.isFetching} />}
            </div>
          ) : shownId ? <div className="pv-read"><Skeleton height={360} /></div> : null}
        </TwoPane>
      )}
    </div>
  );
}
