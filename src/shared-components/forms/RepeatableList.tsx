import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button, Icon, IconButton } from '@shared-components/ui';

interface RepeatableListProps<T> {
  items: T[];
  onChange: (next: T[]) => void;
  makeEmpty: () => T;
  addLabel: string;
  /** Shown when the list is empty, so a blank section reads as "add one" not "broken". */
  emptyHint?: string;
  renderItem: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
  itemNoun?: string;
  reorderable?: boolean;
  maxItems?: number;
  /**
   * Folds each entry to one line that opens on click, one open at a time. Give
   * it whenever an entry has more than two or three fields: a page of open
   * forms is a page nobody can find anything on.
   */
  summary?: (item: T) => { title: string; meta?: string };
  /** What is wrong with an entry, shown on its folded line. */
  problemOf?: (item: T) => string | null;
  /** Turns true when the owner tried to go on: opens the first entry with a problem and moves there. */
  showProblems?: boolean;
}

/**
 * A list of small forms. Removing one leaves "Removed — Undo" in its place
 * until the next change, because a stray click used to take the text with it.
 */
export function RepeatableList<T>({
  items, onChange, makeEmpty, addLabel, emptyHint, renderItem, itemNoun = 'entry', reorderable = false, maxItems, summary, problemOf, showProblems = false,
}: RepeatableListProps<T>) {
  const listId = useId();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [removed, setRemoved] = useState<{ item: T; index: number } | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const firstProblem = problemOf ? items.findIndex((item) => problemOf(item) !== null) : -1;

  const seekProblem = useRef(false);

  useEffect(() => {
    if (!showProblems || firstProblem < 0) return;
    seekProblem.current = true;
    setOpenIndex(firstProblem);
    // Only the attempt matters: following `firstProblem` would jump to the next
    // entry the moment this one is fixed, mid-typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showProblems]);

  // Runs after every render, so it looks once the entry's fields exist.
  useEffect(() => {
    if (!seekProblem.current) return;
    const field = listRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (!field) return;
    seekProblem.current = false;
    field.focus();
  });

  const canAdd = maxItems === undefined || items.length < maxItems;

  const updateAt = (index: number, patch: Partial<T>) => {
    seekProblem.current = false;
    setRemoved(null);
    onChange(items.map((item, current) => (current === index ? { ...item, ...patch } : item)));
  };

  const removeAt = (index: number) => {
    setRemoved({ item: items[index], index });
    setOpenIndex((open) => (open === null || open < index ? open : open === index ? null : open - 1));
    onChange(items.filter((_, current) => current !== index));
  };

  const restore = () => {
    if (!removed) return;
    const next = [...items];
    next.splice(removed.index, 0, removed.item);
    setOpenIndex((open) => (open !== null && open >= removed.index ? open + 1 : open));
    setRemoved(null);
    onChange(next);
  };

  const add = () => {
    setRemoved(null);
    setOpenIndex(items.length);
    onChange([...items, makeEmpty()]);
  };

  const moveBy = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    setRemoved(null);
    setOpenIndex((open) => (open === index ? target : open === target ? index : open));
    onChange(next);
  };

  return (
    <div className="pv-repeat" ref={listRef}>
      {items.length === 0 && emptyHint && !removed ? <p className="pv-small">{emptyHint}</p> : null}

      {items.map((item, index) => {
        const line = summary?.(item);
        const open = !line || openIndex === index;
        const name = line?.title || `${itemNoun} ${index + 1}`;
        const problem = problemOf?.(item) ?? null;
        const bodyId = `${listId}-${index}`;
        return (
          <div key={index} className="pv-repeat-item" data-folded={line && !open ? 'true' : undefined} data-plain={line ? undefined : 'true'} data-problem={problem ? 'true' : undefined}>
            <div className="pv-repeat-tools">
              {line ? (
                <button type="button" className="pv-repeat-summary pv-focusable" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpenIndex(open ? null : index)}>
                  <Icon name="chevron-down" size="sm" />
                  <span className="pv-repeat-title pv-truncate">{line.title || `New ${itemNoun}`}</span>
                  {!open && problem ? <span className="pv-repeat-problem pv-truncate">{problem}</span> : line.meta ? <span className="pv-repeat-meta pv-truncate">{line.meta}</span> : null}
                </button>
              ) : null}
              {reorderable ? (
                <>
                  <IconButton label={`Move ${name} up`} name="chevron-up" disabled={index === 0} onClick={() => moveBy(index, -1)} />
                  <IconButton label={`Move ${name} down`} name="chevron-down" disabled={index === items.length - 1} onClick={() => moveBy(index, 1)} />
                </>
              ) : null}
              <IconButton label={`Remove ${name}`} name="trash" onClick={() => removeAt(index)} />
            </div>
            {open ? <div className="pv-repeat-body" id={bodyId}>{renderItem(item, (patch) => updateAt(index, patch), index)}</div> : null}
          </div>
        );
      })}

      {removed ? (
        <div className="pv-repeat-removed" role="status">
          <span className="pv-truncate">Removed {summary?.(removed.item).title || itemNoun}</span>
          <Button size="sm" onClick={restore}>Undo</Button>
        </div>
      ) : null}

      {canAdd ? (
        <button type="button" className="pv-repeat-add pv-focusable" onClick={add}>
          <Icon name="plus" size="sm" />
          {addLabel}
        </button>
      ) : null}
    </div>
  );
}
