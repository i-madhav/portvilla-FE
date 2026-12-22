import { useRef, useState, type ReactNode } from 'react';
import { Button, EmptyState, IconButton, Notice } from '@shared-components/ui';
import { hasProblems, type Problems } from '@app/lib/profile/validation';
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
interface OpenEntry<T> { index: number | null; draft: T }

/**
 * A list the owner keeps: a table of entries and a panel to edit one.
 *
 * Valid edits save themselves. An entry that cannot be saved yet stays in the
 * panel, says what it needs, and is not left without a decision — the old
 * editors dropped such rows on Save without a word.
 */
export function CollectionEditor<T extends { key?: string }>({
  title, description, noun, addLabel, empty, items, nameOf, columns, makeEmpty, problemsOf, renderFields, onChange, onChangeWithUndo,
}: CollectionEditorProps<T>) {
  const [open, setOpen] = useState<OpenEntry<T> | null>(null);
  const [leaving, setLeaving] = useState(false);
  // Fields such as an image upload call back long after the render they came
  // from; they must patch the entry as it is now.
  const current = useRef<OpenEntry<T> | null>(null);
  current.current = open;
  const list = useRef(items);
  list.current = items;

  const problems = open ? problemsOf(open.draft) : {};
  const unfinished = open !== null && hasProblems(problems);
  const untouched = open !== null && open.index === null && JSON.stringify(open.draft) === JSON.stringify(makeEmpty());
  const blocked = unfinished && !untouched;
  // An entry whose name was just cleared is still known by the one it was saved with.
  const openName = open ? nameOf(open.draft) || (open.index !== null && items[open.index] ? nameOf(items[open.index]) : '') : '';
  useDirtyReporter(`${title}: ${openName || `new ${noun}`}`, blocked);

  const show = (next: OpenEntry<T> | null) => {
    if (blocked) {
      setLeaving(true);
      return;
    }
    setLeaving(false);
    setOpen(next);
  };

  const discard = () => {
    setLeaving(false);
    setOpen(null);
  };

  const update = (patch: Partial<T>) => {
    const entry = current.current;
    if (!entry) return;
    const saved = entry.index === null ? undefined : list.current[entry.index];
    const draft = adoptKeys({ ...entry.draft, ...patch }, saved);
    let { index } = entry;
    if (!hasProblems(problemsOf(draft))) {
      const next = [...list.current];
      if (index === null) index = next.length;
      next[index] = draft;
      list.current = next;
      setLeaving(false);
      onChange(next);
    }
    current.current = { index, draft };
    setOpen(current.current);
  };

  const remove = (index: number) => {
    const next = items.filter((_, position) => position !== index);
    if (open && open.index !== null) {
      if (open.index === index) discard();
      else if (open.index > index) setOpen({ ...open, index: open.index - 1 });
    }
    onChangeWithUndo(`Deleted ${nameOf(items[index]) || noun}`, next, items);
  };

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    if (open?.index === index) setOpen({ ...open, index: target });
    else if (open?.index === target) setOpen({ ...open, index });
    onChangeWithUndo(`Moved ${nameOf(items[index]) || noun} ${delta < 0 ? 'up' : 'down'}`, next, items);
  };

  const add = () => show({ index: null, draft: makeEmpty() });
  const needs = Object.values(problems) as string[];

  return (
    <div className="pv-collection" data-open={open ? 'true' : undefined}>
      <section className="pv-collection-list" aria-label={title}>
        <header className="pv-collection-head">
          <div>
            <h2 className="pv-settings-title">{title}</h2>
            {description ? <p className="pv-settings-note">{description}</p> : null}
          </div>
          {items.length > 0 ? <Button variant="primary" icon="plus" onClick={add}>{addLabel}</Button> : null}
        </header>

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
                  const selected = open?.index === index;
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
              <Button variant="tertiary" danger icon="trash" onClick={discard}>{open.index === null ? `Discard this ${noun}` : 'Discard this change'}</Button>
            </div>
          ) : (
            <>
              {open.index !== null ? <Button variant="tertiary" danger icon="trash" onClick={() => { if (open.index !== null) remove(open.index); }}>Delete</Button> : null}
              <span className="pv-spacer" />
              <Button onClick={() => show(null)}>Done</Button>
            </>
          )}
        >
          <div className="pv-form">
            {renderFields({ value: open.draft, update, problems: leaving ? problems : {} })}
          </div>
        </SidePanel>
      ) : null}
    </div>
  );
}
