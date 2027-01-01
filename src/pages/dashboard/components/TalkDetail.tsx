import { useState } from 'react';
import type { ConversationDetailDto } from '@typings/conversationApi';
import { Button, ButtonLink, Modal } from '@shared-components/ui';
import { formatMinutes, formatWhen } from '@app/lib/format';
import { missedTurns, questionPath, talkTitle } from '../lib/talks';
import { Bubble } from './Bubble';

interface TalkDetailProps {
  talk: ConversationDetailDto;
  agent: string;
  deleting: boolean;
  onDelete: () => void;
}

/** One talk: what it was about, what to do about it, and every word. */
export function TalkDetail({ talk, agent, deleting, onDelete }: TalkDetailProps) {
  const [confirming, setConfirming] = useState(false);
  const waiting = talk.missed.filter((missed) => missed.waiting);
  const missed = missedTurns(talk.turns, talk.missed.map(({ said }) => said));
  const first = { visitor: talk.turns.findIndex((turn) => turn.who === 'visitor'), agent: talk.turns.findIndex((turn) => turn.who === 'agent') };

  return (
    <article className="pv-read" aria-labelledby="pv-talk-title">
      <header className="pv-read-head">
        <h2 className="pv-read-title" id="pv-talk-title">{talkTitle(talk.opening)}</h2>
        <p className="pv-read-lede">{talk.summary ?? `Someone talked to ${agent} for ${formatMinutes(talk.durationSec)}.`}</p>
        <p className="pv-read-facts">
          {[
            formatWhen(talk.startedAt),
            formatMinutes(talk.durationSec),
            ...(talk.shown.length > 0 ? [`Looked at ${talk.shown.join(', ')}`] : []),
            ...(talk.booked ? ['Opened your booking page'] : []),
          ].join(' · ')}
        </p>
      </header>

      {waiting.length > 0 ? (
        <section className="pv-todo" aria-labelledby="pv-todo-title">
          <h3 className="pv-todo-title" id="pv-todo-title">{agent} didn’t know {waiting.length === 1 ? 'one answer' : `${waiting.length} answers`}</h3>
          <ul>
            {waiting.map(({ questionId, said }) => (
              <li key={questionId}>
                <span>“{said}”</span>
                <ButtonLink variant="action" icon="edit" to={questionPath(questionId)}>Write the answer</ButtonLink>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="pv-chat">
        {talk.turns.map((turn, index) => (
          <Bubble key={index} who={turn.who} name={turn.who === 'visitor' ? 'Visitor' : agent} named={index === first[turn.who]} missed={missed.has(index)}>
            {turn.text}
          </Bubble>
        ))}
      </div>

      <footer className="pv-read-foot">
        <Button variant="tertiary" danger icon="trash" onClick={() => setConfirming(true)}>Delete this conversation</Button>
      </footer>

      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        role="alertdialog"
        title="Delete this conversation?"
        footer={
          <>
            <Button variant="tertiary" onClick={() => setConfirming(false)}>Keep it</Button>
            <Button danger icon="trash" loading={deleting} onClick={onDelete}>Delete</Button>
          </>
        }
      >
        <p className="pv-body">Everything that was said in it is deleted for good. Your answers stay.</p>
      </Modal>
    </article>
  );
}
