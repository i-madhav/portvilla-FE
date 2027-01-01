import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { QuestionDto } from '@typings/conversationApi';
import { ROUTES } from '@routes/index';
import { useAnswerQuestion, useDeleteQuestion, useQuestions } from '@api-hooks/conversation/useConversationHooks';
import { ButtonLink, EmptyState, ErrorState, Segmented, Skeleton } from '@shared-components/ui';
import { useMediaQuery } from '@app/hooks/useMediaQuery';
import { useToast } from '@app/providers/toast';
import { AnswerForm } from '../components/AnswerForm';
import { TwoPane } from '../components/TwoPane';
import { useDirtyReporter } from '../hooks/useDirtyReporter';
import { useDashboard } from '../lib/context';
import { ONE_PANE } from '../lib/layout';
import { questionPath } from '../lib/talks';

import '../talks.css';

const SHOW = [{ value: 'waiting', label: 'To answer' }, { value: 'answered', label: 'Answered' }] as const;
type Shown = (typeof SHOW)[number]['value'];

/** What the agent did not know, most asked first. Answer one, and the next is there. */
export function QuestionsView() {
  const { profile } = useDashboard();
  const agent = profile.agentPersona.agentName;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [query] = useSearchParams();
  const questionId = query.get('pick');
  const onePane = useMediaQuery(ONE_PANE);
  const questions = useQuestions();
  const answer = useAnswerQuestion();
  const remove = useDeleteQuestion();
  const [picked, setPicked] = useState<Shown>('waiting');
  /** What was typed for each question, so looking at another loses nothing. */
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const data = questions.data;
  const linked = questionId && data ? [...data.waiting, ...data.answered].find(({ id }) => id === questionId) ?? null : null;
  const show: Shown = linked ? (linked.answer === null ? 'waiting' : 'answered') : picked;
  const list = data?.[show] ?? [];
  const question = linked ?? (onePane ? null : list[0] ?? null);
  const text = question ? drafts[question.id] ?? question.answer ?? '' : '';

  useDirtyReporter('Questions: an answer you typed is not saved', Object.entries(drafts).some(([id, draft]) => {
    const saved = data && [...data.waiting, ...data.answered].find((item) => item.id === id);
    return Boolean(saved && draft.trim() && draft.trim() !== saved.answer);
  }));

  const forget = (id: string) => setDrafts((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)));
  const nextAfter = (id: string): QuestionDto | undefined => {
    const at = list.findIndex((item) => item.id === id);
    return list[at + 1] ?? list.find((item) => item.id !== id);
  };
  const open = (next: QuestionDto | undefined) => navigate(next ? questionPath(next.id) : ROUTES.QUESTIONS);
  const failed = (title: string) => (error: Error) => showToast({ type: 'error', title, message: error.message });

  const save = (item: QuestionDto) => {
    const next = item.answer === null ? nextAfter(item.id) : item;
    answer.mutate({ id: item.id, answer: text.trim() }, {
      onSuccess: () => {
        forget(item.id);
        showToast({ type: 'success', title: `Saved. ${agent} knows this now.`, message: '' });
        open(next);
      },
      onError: failed('Couldn’t save your answer'),
    });
  };

  const discard = (item: QuestionDto) => {
    const next = nextAfter(item.id);
    remove.mutate(item.id, {
      onSuccess: () => {
        forget(item.id);
        showToast({ type: 'info', title: item.answer === null ? 'Question removed' : 'Answer removed', message: '' });
        open(next);
      },
      onError: failed('Couldn’t remove it'),
    });
  };

  if (questions.isError && !data) {
    return (
      <div className="pv-talks"><div className="pv-talks-alone">
        <ErrorState title="Questions didn’t load" reason="They are safe. Check your connection and try again." onRetry={() => void questions.refetch()} retrying={questions.isFetching} />
      </div></div>
    );
  }
  if (!data) return <div className="pv-talks"><div className="pv-talks-alone" role="status" aria-label="Loading questions"><Skeleton height={360} /></div></div>;
  if (data.waiting.length + data.answered.length === 0) {
    return (
      <div className="pv-talks"><div className="pv-talks-alone">
        <EmptyState
          icon="inbox"
          title="No questions yet"
          reason={`When someone asks ${agent} something it doesn’t know, the question waits here for your answer.`}
          action={<ButtonLink to={ROUTES.CONVERSATIONS}>See your conversations</ButtonLink>}
        />
      </div></div>
    );
  }

  return (
    <div className="pv-talks">
      <TwoPane
        label="Questions"
        open={linked !== null}
        backLabel="All questions"
        onBack={() => navigate(ROUTES.QUESTIONS)}
        list={
          <>
            <div className="pv-two-tools">
              <Segmented label="Which questions" options={SHOW} value={show} onChange={(next) => { setPicked(next); navigate(ROUTES.QUESTIONS); }} />
            </div>
            {list.length === 0 ? (
              <p className="pv-two-none">{show === 'waiting' ? `You are all caught up. ${agent} had an answer for everything.` : 'The questions you answer are kept here.'}</p>
            ) : (
              <ul className="pv-pick">
                {list.map((item) => (
                  <li key={item.id}>
                    <Link className="pv-pick-item pv-focusable" aria-current={item.id === question?.id ? 'true' : undefined} to={questionPath(item.id)}>
                      <span className="pv-pick-title">{item.text}</span>
                      <span className="pv-pick-note">{item.people === 1 ? '1 person' : `${item.people} people`} asked</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        }
      >
        {question ? (
          <AnswerForm
            key={question.id}
            question={question}
            agent={agent}
            text={text}
            onText={(next) => setDrafts((all) => ({ ...all, [question.id]: next }))}
            saving={answer.isPending}
            onSave={() => save(question)}
            onSkip={nextAfter(question.id) ? () => open(nextAfter(question.id)) : undefined}
            onRemove={() => discard(question)}
          />
        ) : null}
      </TwoPane>
    </div>
  );
}
