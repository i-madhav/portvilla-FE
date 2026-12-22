import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, EmptyState, IconButton, Notice } from '@shared-components/ui';
import { useToast } from '@app/providers/toast';
import { MAX_ENTRIES, hasProblems, type Problems } from '@app/lib/profile/validation';
import { useDirtyReporter } from '../hooks/useDirtyReporter';
import { adoptKeys } from '../lib/autosave';
import { SidePanel } from './SidePanel';

export interface CollectionColumn<T> {
  header: string;
  cell: (item: T) => ReactNode;
  /** Mono, tabular, right-aligned. */
  numeric?: boolean;
  /** Hidden while the panel is open beside the table: the panel shows it. */
  secondary?: boolean;
}

export interface EntryFieldsProps<T> {
  value: T;
  update: (patch: Partial<T>) => void;
  /** Messages to show under fields. Empty until the owner tries to leave the entry unfinished. */
  problems: Problems<T>;
}

interface CollectionEditorProps<T extends { key?: string }> {
  title: string;
  description?: string;
  /** Singular, lower case: "role", "project". */
  noun: string;
  addLabel: string;
  empty: { title: string; reason: string };
  /** A faster way in, between the heading and the table. */
  quickAdd?: ReactNode;
  items: T[];
  /** What names an entry in the first column, in messages and in the panel title. */
  nameOf: (item: T) => string;
  columns: CollectionColumn<T>[];
  makeEmpty: () => T;
  /** From `lib/profile/validation`. An entry with problems is never saved, and never dropped. */
  problemsOf: (item: T) => Problems<T>;
  renderFields: (props: EntryFieldsProps<T>) => ReactNode;
  /** Called with the whole list on every valid change. */
  onChange: (items: T[]) => void;
  /** Called for a delete or a move, which offer Undo. */
  onChangeWithUndo: (message: string, items: T[], previous: T[]) => void;
}

/** The entry open in the panel. `index` is null until a new entry is first saved. */
interface OpenEntry<T> {
  /** A new number each time the panel opens, so its fields start clean. */
  id: number;
  index: number | null;
  draft: T;
}

/**
 * Where an open entry is in the list now, or -1. Its key says so, because an
 * Undo can shift every row; the index only serves until the server gives one.
 */
function positionIn<T extends { key?: string }>(items: T[], { index, draft }: OpenEntry<T>): number {
  if (draft.key) return items.findIndex((item) => item.key === draft.key);
  return index !== null && index < items.length ? index : -1;
}

/**
 * A list the owner keeps: a table of entries and a panel to edit one.
 *
 * Valid edits save themselves. An entry that cannot be saved yet stays in the
 * panel, says what it needs, and is not left without a decision — the old
 * editors dropped such rows on Save without a word.
 */
export function CollectionEditor<T extends { key?: string }>({
  title, description, noun, addLabel, empty, quickAdd, items, nameOf, columns, makeEmpty, problemsOf, renderFields, onChange, onChangeWithUndo,
}: CollectionEditorProps<T>) {
  const { showToast } = useToast();
  const [open, setOpen] = useState<OpenEntry<T> | null>(null);
  const [leaving, setLeaving] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const openings = useRef(0);
  const discarded = useRef(0);
  // Fields such as an image upload call back long after the render they came
  // from; they must patch the entry they belong to, as it is now.
  const current = useRef<OpenEntry<T> | null>(null);
  current.current = open;
  const list = useRef(items);
  list.current = items;

  const position = open ? positionIn(items, open) : -1;
  const problems = open ? problemsOf(open.draft) : {};
  const unfinished = open !== null && hasProblems(problems);
  const untouched = open !== null && position < 0 && JSON.stringify(open.draft) === JSON.stringify(makeEmpty());
  const blocked = unfinished && !untouched;
  // An entry whose name was just cleared is still known by the one it was saved with.
  const openName = open ? nameOf(open.draft) || (items[position] ? nameOf(items[position]) : '') : '';
  useDirtyReporter(`${title}: ${openName || `new ${noun}`}`, blocked);

  const show = (next: Omit<OpenEntry<T>, 'id'> | null) => {
    if (blocked) {
      setLeaving(true);
      return;
    }
    setLeaving(false);
    setOpen(next && { ...next, id: ++openings.current });
  };

  const discard = () => {
    if (open) discarded.current = open.id;
    setLeaving(false);
    setOpen(null);
  };

  const update = (from: OpenEntry<T>, patch: Partial<T>) => {
    // The list here stops following the profile once the page is left; writing
    // it back would undo whatever changed since.
    if (!mounted.current) {
      showToast({ type: 'error', title: `${title}: the image wasn’t added`, message: 'You left the page before it finished uploading.' });
      return;
    }
    const showing = current.current?.id === from.id;
    if (!showing && discarded.current === from.id) return;
    // An upload that ends after its panel was closed still belongs to its entry.
    const entry = showing && current.current ? current.current : from;
    const at = positionIn(list.current, entry);
    if (!showing && at < 0 && entry.index !== null) return; // deleted meanwhile
    const saved = list.current[at];
    const draft = adoptKeys({ ...(showing || !saved ? entry.draft : saved), ...patch }, saved);
    let index = at < 0 ? null : at;
    if (!hasProblems(problemsOf(draft))) {
      const next = [...list.current];
      index ??= next.length;
      next[index] = draft;
      list.current = next;
      if (showing) setLeaving(false);
      onChange(next);
    }
    if (!showing) return;
    current.current = { ...entry, index, draft };
    setOpen(current.current);
  };

  const remove = (index: number) => {
    const next = items.filter((_, other) => other !== index);
    if (position === index) discard();
    else if (open && position > index) setOpen({ ...open, index: position - 1 });
    onChangeWithUndo(`Deleted ${nameOf(items[index]) || noun}`, next, items);
  };

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    if (open && position === index) setOpen({ ...open, index: target });
    else if (open && position === target) setOpen({ ...open, index });
    onChangeWithUndo(`Moved ${nameOf(items[index]) || noun} ${delta < 0 ? 'up' : 'down'}`, next, items);
  };

  const add = () => show({ index: null, draft: makeEmpty() });
  const full = items.length >= MAX_ENTRIES;
  const needs = Object.values(problems) as string[];

  return (
    <div className="pv-collection" data-open={open ? 'true' : undefined}>
      <section className="pv-collection-list" aria-label={title}>
        <header className="pv-collection-head">
          <div>
            <h2 className="pv-settings-title">{title}</h2>
            {description ? <p className="pv-settings-note">{description}</p> : null}
          </div>
          {full ? <p className="pv-settings-note">{MAX_ENTRIES} is the most you can keep. Delete one to add another.</p> : null}
          {items.length > 0 && !full ? <Button variant="primary" icon="plus" onClick={add}>{addLabel}</Button> : null}
        </header>
        {quickAdd ? <div className="pv-collection-quick">{quickAdd}</div> : null}

        {items.length === 0 ? (
          <EmptyState icon="plus" title={empty.title} reason={empty.reason} action={<Button variant="primary" icon="plus" onClick={add}>{addLabel}</Button>} />
        ) : (
          <div className="pv-table-scroll">
            <table className="pv-table pv-collection-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  {columns.map((column) => <th key={column.header} scope="col" data-secondary={column.secondary} className={column.numeric ? 'pv-num' : undefined}>{column.header}</th>)}
                  <th scope="col"><span className="pv-sr">Order and delete</span></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => {
                  const name = nameOf(item) || `Untitled ${noun}`;
                  const selected = position === index;
                  return (
                    <tr key={item.key ?? `new-${index}`} data-selected={selected ? 'true' : undefined} onClick={() => { if (!selected) show({ index, draft: item }); }}>
                      <th scope="row">
                        <button type="button" className="pv-row-name pv-focusable" aria-expanded={selected}>{name}</button>
                      </th>
                      {columns.map((column) => <td key={column.header} data-label={column.header} data-secondary={column.secondary} className={column.numeric ? 'pv-num' : undefined}>{column.cell(item)}</td>)}
                      <td className="pv-row-tools" onClick={(event) => event.stopPropagation()}>
                        <IconButton label={`Move ${name} up`} name="chevron-up" disabled={index === 0} onClick={() => move(index, -1)} />
                        <IconButton label={`Move ${name} down`} name="chevron-down" disabled={index === items.length - 1} onClick={() => move(index, 1)} />
                        <IconButton label={`Delete ${name}`} name="trash" onClick={() => remove(index)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {open ? (
        <SidePanel
          title={openName || `New ${noun}`}
          onClose={() => show(null)}
          footer={blocked ? (
            <div className="pv-panel-status">
              <Notice tone={leaving ? 'error' : 'info'}>Not saved yet. {needs.join('. ')}.</Notice>
              <Button variant="tertiary" danger icon="trash" onClick={discard}>{position < 0 ? `Discard this ${noun}` : 'Discard this change'}</Button>
            </div>
          ) : (
            <>
              {position >= 0 ? <Button variant="tertiary" danger icon="trash" onClick={() => remove(position)}>Delete</Button> : null}
              <span className="pv-spacer" />
              <Button onClick={() => show(null)}>Done</Button>
            </>
          )}
        >
          <div className="pv-form" key={open.id}>
            {renderFields({ value: open.draft, update: (patch) => update(open, patch), problems: leaving ? problems : {} })}
          </div>
        </SidePanel>
      ) : null}
    </div>
  );
}
