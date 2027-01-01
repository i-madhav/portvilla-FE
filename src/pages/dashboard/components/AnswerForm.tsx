import type { FormEvent } from 'react';
import { MAX_ANSWER_LENGTH, type QuestionDto } from '@typings/conversationApi';
import { Button, TextareaField } from '@shared-components/ui';
import { Bubble } from './Bubble';

interface AnswerFormProps {
  question: QuestionDto;
  agent: string;
  text: string;
  onText: (text: string) => void;
  saving: boolean;
  onSave: () => void;
  /** Absent when there is no other question to go to. */
  onSkip?: () => void;
  onRemove: () => void;
}

/** One question, one box, one button. */
export function AnswerForm({ question, agent, text, onText, saving, onSave, onSkip, onRemove }: AnswerFormProps) {
  const answered = question.answer !== null;
  const ready = text.trim() !== '' && text.trim() !== question.answer;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (ready) onSave();
  };

  return (
    <form className="pv-read pv-answer" aria-labelledby="pv-answer-title" onSubmit={submit}>
      <header className="pv-read-head">
        <h2 className="pv-read-title" id="pv-answer-title">{question.text}</h2>
        <p className="pv-read-lede">
          {answered
            ? `${agent} says this when someone asks. You can change it any time.`
            : `${question.people === 1 ? '1 person' : `${question.people} people`} asked this, and ${agent} didn’t know. Write it once and ${agent} will know from now on.`}
        </p>
      </header>

      <TextareaField
        label="Your answer"
        hint="Write it the way you would say it to someone. Visitors will hear it."
        rows={6}
        maxLength={MAX_ANSWER_LENGTH}
        value={text}
        onChange={(event) => onText(event.target.value)}
      />

      <div className="pv-answer-actions">
        <Button type="submit" variant="primary" size="lg" loading={saving} disabled={!ready}>{answered ? 'Save changes' : 'Save answer'}</Button>
        {!answered && onSkip ? <Button size="lg" onClick={onSkip}>Skip for now</Button> : null}
      </div>

      {text.trim() ? (
        <section className="pv-answer-next" aria-labelledby="pv-answer-next-title">
          <h3 className="pv-todo-title" id="pv-answer-next-title">{agent} will say something like this</h3>
          <div className="pv-chat">
            <Bubble who="visitor" name="Visitor">{question.text}</Bubble>
            <Bubble who="agent" name={agent}>{text.trim()}</Bubble>
          </div>
        </section>
      ) : null}

      <footer className="pv-read-foot">
        <Button variant="tertiary" danger icon="trash" onClick={onRemove}>{answered ? 'Remove this answer' : 'This isn’t a real question'}</Button>
      </footer>
    </form>
  );
}
