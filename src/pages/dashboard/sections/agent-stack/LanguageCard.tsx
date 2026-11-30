import { useMemo, useState } from 'react';
import type { ListenMode, ReplyLanguage } from '@typings/profileApi';
import { Notice, Segmented, SelectField } from '@shared-components/ui';
import { LISTEN_COPY, LISTEN_LABELS, REPLY_COPY, REPLY_LABELS, toOptions } from '@app/lib/profile/options';
import { EditableSection } from '../../components/EditableSection';
import { EditActions } from '../../components/EditActions';
import { KeyValue, KeyValueList } from '../../components/KeyValue';
import { useSectionForm } from '../../hooks/useSectionForm';
import { coerceReply, languageLabel, reconcileLanguage } from '../../lib/agentStack';
import type { StackCardProps, StackEditProps } from './types';

const LISTEN_OPTIONS = toOptions(LISTEN_LABELS);
const REPLY_OPTIONS = toOptions(REPLY_LABELS);

/** Which language the agent speaks, who it can understand, and what it answers in. */
export function LanguageCard(props: StackCardProps) {
  const { stack, catalog } = props;
  return (
    <EditableSection
      title="Language"
      description="The language your agent speaks by default, and what happens when a visitor speaks another."
      view={
        <KeyValueList>
          <KeyValue label="Primary language" value={languageLabel(catalog, stack.language.primary)} />
          <KeyValue label="Understands" value={LISTEN_LABELS[stack.language.listen]} />
          <KeyValue label="Replies in" value={REPLY_LABELS[stack.language.reply]} />
        </KeyValueList>
      }
      edit={({ done }) => <LanguageEdit {...props} done={done} />}
    />
  );
}

function LanguageEdit({ stack, catalog, save, done }: StackEditProps) {
  const [primary, setPrimary] = useState(stack.language.primary);
  const [listen, setListen] = useState<ListenMode>(stack.language.listen);
  const [reply, setReply] = useState<ReplyLanguage>(stack.language.reply);
  const form = useSectionForm(save, done);

  const languageOptions = useMemo(
    () => catalog.languages.map((l) => ({ value: l.code, label: l.label })),
    [catalog.languages],
  );
  const change = useMemo(
    () => (primary === stack.language.primary ? null : reconcileLanguage(catalog, stack, primary)),
    [catalog, stack, primary],
  );
  const effectiveReply = coerceReply(listen, reply);

  return (
    <form
      className="pv-form"
      onSubmit={form.submit(() => ({
        agentStack: {
          ...change?.patch,
          language: { primary, listen, reply: effectiveReply },
        },
      }))}
    >
      <SelectField label="Primary language" options={languageOptions} value={primary} onChange={setPrimary} />
      {change?.notes.map((note) => <Notice key={note}>{note}</Notice>)}

      <div className="pv-field-chrome">
        <Segmented label="Understands" options={LISTEN_OPTIONS} value={listen} onChange={setListen} />
        <p className="pv-field-hint">{LISTEN_COPY[listen]}</p>
      </div>

      <div className="pv-field-chrome">
        <Segmented label="Replies in" options={REPLY_OPTIONS} value={effectiveReply} onChange={setReply} />
        <p className="pv-field-hint">
          {listen === 'primary'
            ? 'With listening set to one language, replies are always in that language.'
            : REPLY_COPY[effectiveReply]}
        </p>
      </div>

      <EditActions onCancel={done} saving={form.saving} />
    </form>
  );
}
