import type { ReactNode } from 'react';
import { Icon, IconButton } from '@shared-components/ui';

interface RepeatableListProps<T> {
  items: T[];
  onChange: (next: T[]) => void;
  /** Factory for a new, empty entry (with all required DTO fields defaulted). */
  makeEmpty: () => T;
  addLabel: string;
  emptyHint?: string;
  /** Render the editable fields for one entry; call `update` with a partial patch. */
  renderItem: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
  /** Noun for each entry's controls, e.g. "role" → "Remove role 2". */
  itemNoun?: string;
  /**
   * Show move up/down controls.
   *
   * Only for lists where array order *is* meaning — a work's stages are an arc,
   * and the agent walks them in the order stored. Everywhere else, reorder
   * controls are two more buttons that change nothing.
   */
  reorderable?: boolean;
  /** Hide the add button past this many entries — mirrors an API array cap. */
  maxItems?: number;
}

/**
 * Generic add / remove list editor used across onboarding and the dashboard.
 * Each entry is a tile with its own controls; an add button appends a fresh
 * entry from `makeEmpty`.
 */
export function RepeatableList<T>({
  items,
  onChange,
  makeEmpty,
  addLabel,
  emptyHint,
  renderItem,
  itemNoun = 'entry',
  reorderable = false,
  maxItems,
}: RepeatableListProps<T>) {
  const canAdd = maxItems === undefined || items.length < maxItems;
  const updateAt = (index: number, patch: Partial<T>) =>
    onChange(items.map((item, current) => (current === index ? { ...item, ...patch } : item)));
  const removeAt = (index: number) => onChange(items.filter((_, current) => current !== index));
  const add = () => onChange([...items, makeEmpty()]);

  const moveBy = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="pv-repeat">
      {items.length === 0 && emptyHint ? <p className="pv-small">{emptyHint}</p> : null}

      {items.map((item, index) => (
        <div key={index} className="pv-repeat-item">
          <div className="pv-repeat-tools">
            {reorderable ? (
              <>
                <IconButton label={`Move ${itemNoun} ${index + 1} up`} name="chevron-up" disabled={index === 0} onClick={() => moveBy(index, -1)} />
                <IconButton label={`Move ${itemNoun} ${index + 1} down`} name="chevron-down" disabled={index === items.length - 1} onClick={() => moveBy(index, 1)} />
              </>
            ) : null}
            <IconButton label={`Remove ${itemNoun} ${index + 1}`} name="trash" onClick={() => removeAt(index)} />
          </div>
          {renderItem(item, (patch) => updateAt(index, patch), index)}
        </div>
      ))}

      {canAdd ? (
        <button type="button" className="pv-repeat-add pv-focusable" onClick={add}>
          <Icon name="plus" size="sm" />
          {addLabel}
        </button>
      ) : null}
    </div>
  );
}
