import { useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { Button, IconButton, Notice } from '@shared-components/ui';
import { ChipInput, type ChipInputHandle } from '@shared-components/forms/ChipInput';
import { CapabilityFields } from '@shared-components/profile-fields/CapabilityFields';
import { emptyCapability } from '@app/lib/profile/entryFactories';
import { entityCopy } from '@app/lib/profile/entityCopy';
import { PROFICIENCY_LABELS } from '@app/lib/profile/options';
import type { CapabilityEntryDto, EntityType } from '@typings/profileApi';
import { StepActions } from '../components/StepActions';
import { StepForm, type StepProps } from '../components/StepForm';
import { StepHeader } from '../components/StepHeader';

const MAX_CAPABILITIES = 100;

const EXAMPLES: Record<EntityType, string> = {
  individual: 'React, system design, brand strategy',
  company: 'Payments, data analytics, consulting',
  product: 'Live sync, reporting, single sign-on',
  organization: 'Mentoring, events, advocacy',
};

const detailOf = ({ proficiency, yearsOfExperience, category }: CapabilityEntryDto) => [
  proficiency && PROFICIENCY_LABELS[proficiency],
  yearsOfExperience !== null && yearsOfExperience !== undefined && `${yearsOfExperience} ${yearsOfExperience === 1 ? 'yr' : 'yrs'}`,
  category,
].filter(Boolean).join(' · ');

interface Removed {
  entry: CapabilityEntryDto;
  index: number;
}

/** What the agent can speak to. Names go in fast; level and detail are one click into each. */
export function SkillsStep({ flow }: StepProps) {
  const { data, patch } = flow;
  const { capabilities } = data;
  const { entityType } = data.identity;
  const copy = entityCopy(entityType);
  const one = copy.capability;
  const many = copy.capabilityPlural;
  const count = capabilities.length;
  const found = data.fromResume?.capabilities ?? 0;

  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [removed, setRemoved] = useState<Removed[]>([]);
  const entry = useRef<ChipInputHandle>(null);
  const list = useRef<HTMLUListElement>(null);
  // The focused control goes away on remove and undo; this says where focus lands.
  const focusNext = useRef<number | null>(null);

  const focusChip = (index: number) => {
    const chips = list.current?.querySelectorAll<HTMLButtonElement>('.pv-skill-open') ?? [];
    const target = chips[Math.min(index, chips.length - 1)];
    if (target) target.focus();
    else entry.current?.focus();
  };

  useLayoutEffect(() => {
    if (focusNext.current === null) return;
    focusChip(focusNext.current);
    focusNext.current = null;
  });

  const remove = (index: number) => {
    setRemoved((all) => [...all, { entry: capabilities[index], index }]);
    setOpenIndex((open) => (open === null || open < index ? open : open === index ? null : open - 1));
    patch({ capabilities: capabilities.filter((_, current) => current !== index) });
  };

  const undo = () => {
    const last = removed.at(-1);
    if (!last) return;
    setRemoved(removed.slice(0, -1));
    // It may have been typed in again since.
    if (capabilities.some((item) => item.name.toLowerCase() === last.entry.name.toLowerCase())) return;
    const index = Math.min(last.index, count);
    setOpenIndex((open) => (open !== null && open >= index ? open + 1 : open));
    focusNext.current = index;
    patch({ capabilities: [...capabilities.slice(0, index), last.entry, ...capabilities.slice(index)] });
  };

  // Pressing Back, Finish later or Continue keeps the box focused, so nothing
  // above the buttons moves mid-click; what is in the box is added by the click.
  const addPending = (event: MouseEvent) => {
    if (entry.current?.flush() === false) {
      event.preventDefault();
      event.stopPropagation();
      entry.current.focus();
    }
  };

  const last = removed.at(-1);

  return (
    <StepForm flow={flow}>
      <StepHeader
        title={entityType === 'individual' ? 'Your expertise' : `Your ${copy.capabilities.toLowerCase()}`}
        subtitle={`The ${many} your agent can speak about. Names are enough; you can add a level or detail to any of them.`}
      />

      {found > 0 ? <Notice>{found} {found === 1 ? one : many} from your résumé. Remove what isn’t right.</Notice> : null}

      <ChipInput
        ref={entry}
        label={`Add ${many}`}
        values={capabilities.map((item) => item.name)}
        onAdd={(names) => patch({ capabilities: [...capabilities, ...names.map(emptyCapability)] })}
        onRemoveLast={() => remove(count - 1)}
        max={MAX_CAPABILITIES}
        placeholder={EXAMPLES[entityType]}
      />

      {count > 0 ? (
        <div className="pv-skills">
          <p className="pv-field-hint">
            {count} {count === 1 ? one : many}
            {count >= MAX_CAPABILITIES ? `, and ${MAX_CAPABILITIES} is the most.` : '. Select one to add detail.'}
          </p>
          <ul ref={list} className="pv-skills-list" aria-label={`Your ${many}`}>
            {capabilities.map((item, index) => {
              const open = openIndex === index;
              const detail = detailOf(item);
              const close = () => {
                setOpenIndex(null);
                focusChip(index);
              };
              return (
                <li key={index} className="pv-skill" data-open={open || undefined}>
                  <span className="pv-skill-chip">
                    <button type="button" className="pv-skill-open pv-focusable" aria-expanded={open} title={item.name} onClick={() => setOpenIndex(open ? null : index)}>
                      <span className="pv-truncate">{item.name}</span>
                      {detail ? <span className="pv-skill-detail pv-truncate">{detail}</span> : null}
                    </button>
                    <IconButton label={`Remove ${item.name}`} name="close" size="sm" onClick={() => { focusNext.current = index; remove(index); }} />
                  </span>
                  {open ? (
                    <SkillDetails
                      value={item}
                      all={capabilities}
                      onChange={(change) => patch({ capabilities: capabilities.map((other, current) => (current === index ? { ...other, ...change } : other)) })}
                      onClose={close}
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="pv-small">Nothing here yet. Your agent only talks about what you add.</p>
      )}

      {last ? (
        <div className="pv-repeat-removed" role="status">
          <span className="pv-truncate">Removed {last.entry.name}</span>
          <Button size="sm" onClick={undo}>Undo</Button>
        </div>
      ) : null}

      <div onMouseDown={(event) => event.preventDefault()} onClickCapture={addPending}>
        <StepActions flow={flow} allowFinish />
      </div>
    </StepForm>
  );
}

interface SkillDetailsProps {
  value: CapabilityEntryDto;
  all: CapabilityEntryDto[];
  onChange: (change: Partial<CapabilityEntryDto>) => void;
  onClose: () => void;
}

/** The optional refinements of one entry. */
function SkillDetails({ value, all, onChange, onClose }: SkillDetailsProps) {
  // Held only while the typed name cannot be saved; the entry keeps its last good one.
  const [rejected, setRejected] = useState<{ text: string; reason: string } | null>(null);

  const rename = (text: string) => {
    const name = text.trim().toLowerCase();
    const reason = !name
      ? 'A name is needed.'
      : all.some((item) => item !== value && item.name.toLowerCase() === name) ? 'You already have that one.' : null;
    setRejected(reason ? { text, reason } : null);
    if (!reason) onChange({ name: text });
  };

  // Enter here means "done with this one", not "continue to the next step".
  const onKeyDown = (event: KeyboardEvent) => {
    const field = event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement;
    if (event.key !== 'Escape' && !(event.key === 'Enter' && field)) return;
    event.preventDefault();
    onClose();
  };

  return (
    <div className="pv-skill-panel" role="group" aria-label={`Details for ${value.name}`} onKeyDown={onKeyDown}>
      <CapabilityFields
        value={{ ...value, name: rejected?.text ?? value.name }}
        all={all}
        problems={rejected ? { name: `${rejected.reason} Still saved as “${value.name}”.` } : {}}
        update={({ name, ...change }) => (name === undefined ? onChange(change) : rename(name))}
        onNameBlur={() => {
          setRejected(null);
          if (value.name !== value.name.trim()) onChange({ name: value.name.trim() });
        }}
      />
      <div>
        <Button size="sm" icon="check" onClick={onClose}>Done</Button>
      </div>
    </div>
  );
}
