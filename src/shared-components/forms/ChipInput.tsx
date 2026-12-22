import {
  forwardRef, useEffect, useImperativeHandle, useRef, useState,
  type ClipboardEvent, type KeyboardEvent,
} from 'react';
import { Field } from '@shared-components/ui';

interface ChipInputProps {
  label: string;
  /** Names already in the list; matched regardless of case. */
  values: readonly string[];
  onAdd: (names: string[]) => void;
  /** Backspace in the empty box. Give it only where removal can be undone. */
  onRemoveLast?: () => void;
  max: number;
  placeholder?: string;
}

export interface ChipInputHandle {
  /** Adds what is still in the box. False when something could not be added and stays there. */
  flush: () => boolean;
  focus: () => void;
}

const SEPARATORS = /[,\r\n]+/;
const HELP = 'Press Enter or comma after each one, or paste a list.';
const LIST_MARK = /^\s*[•*-]\s+/;

/**
 * The box that turns text into list entries: Enter, a comma or a pasted list,
 * several at once. Leaving it adds what was typed, so nothing is lost.
 */
export const ChipInput = forwardRef<ChipInputHandle, ChipInputProps>(function ChipInput(
  { label, values, onAdd, onRemoveLast, max, placeholder },
  ref,
) {
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');
  const input = useRef<HTMLInputElement>(null);
  // Read by blur, click and unmount in the same tick, before a render can catch up.
  const pending = useRef('');

  const write = (text: string) => {
    pending.current = text;
    setDraft(text);
  };

  const add = (text: string): boolean => {
    const known = new Set(values.map((value) => value.toLowerCase()));
    const fresh: string[] = [];
    const repeated: string[] = [];
    const over: string[] = [];
    for (const part of text.split(SEPARATORS)) {
      const name = part.replace(LIST_MARK, '').trim();
      if (!name) continue;
      if (known.has(name.toLowerCase())) repeated.push(name);
      else if (values.length + fresh.length >= max) over.push(name);
      else {
        known.add(name.toLowerCase());
        fresh.push(name);
      }
    }
    write(over.join(', '));
    setMessage([
      fresh.length > 1 ? `Added ${fresh.length}.` : fresh.length === 1 ? `Added ${fresh[0]}.` : '',
      repeated.length ? `Already in your list: ${repeated.join(', ')}.` : '',
      over.length ? `The list holds ${max}. Not added yet, still in the box. Remove one to make room, or clear the box.` : '',
    ].filter(Boolean).join(' '));
    if (fresh.length) onAdd(fresh);
    return over.length === 0;
  };

  const flush = () => !pending.current.trim() || add(pending.current);

  useImperativeHandle(ref, () => ({
    flush,
    focus: () => {
      input.current?.focus();
      // Already focused does not scroll, and the reason sits under the box.
      input.current?.scrollIntoView({ block: 'center' });
    },
  }));

  // Browser Back leaves the step without a blur.
  const leaving = useRef(flush);
  leaving.current = flush;
  useEffect(() => () => { leaving.current(); }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      // Never submit from here: Enter means "add this one".
      event.preventDefault();
      if (!event.nativeEvent.isComposing) flush();
      return;
    }
    // A held key must not eat through the list once the text is gone.
    if (event.key === 'Backspace' && !pending.current && !event.repeat && values.length > 0) onRemoveLast?.();
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    // A one-line input would glue the lines together, so read the clipboard itself.
    const pasted = event.clipboardData.getData('text');
    if (!SEPARATORS.test(pasted)) return;
    event.preventDefault();
    const { value, selectionStart, selectionEnd } = event.currentTarget;
    add(`${value.slice(0, selectionStart ?? value.length)}${pasted}${value.slice(selectionEnd ?? value.length)}`);
  };

  return (
    <Field label={label}>
      {({ id }) => (
        <>
          <input
            ref={input}
            id={id}
            className="pv-field"
            aria-describedby={`${id}-help`}
            value={draft}
            placeholder={placeholder}
            autoComplete="off"
            enterKeyHint="enter"
            onChange={(event) => {
              const text = event.target.value;
              // Phone keyboards do not report a comma key, so look at the text.
              if (text.includes(',') && values.length < max) add(text);
              else {
                write(text);
                setMessage('');
              }
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onBlur={flush}
          />
          <p id={`${id}-help`} className="pv-field-hint" role="status">{message || HELP}</p>
        </>
      )}
    </Field>
  );
});
