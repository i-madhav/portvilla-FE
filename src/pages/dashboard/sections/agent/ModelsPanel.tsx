import { useEffect, useRef, useState } from 'react';
import { useAgentStackCatalog } from '@api-hooks/profile/useProfileHooks';
import { ROUTES } from '@routes/index';
import { ListenMode, type AgentStackCatalogDto, type AgentStackDto, type CatalogSttModel } from '@typings/profileApi';
import { Button, ButtonLink, ErrorState, Notice, SettingRow, SettingsGroup, Skeleton } from '@shared-components/ui';
import { useDashboard } from '../../lib/context';
import { findPreset, languageLabel, sttFor, sttHears } from '../../lib/agentStack';
import { useVoiceChange } from './VoiceChange';
import { RecognisedWords } from './RecognisedWords';

const VOICE_PAGE = `${ROUTES.AGENT}/voice`;

/** What thinks and what listens. A ready-made voice decides both; a custom setup chooses them here. */
export function ModelsPanel() {
  const { profile } = useDashboard();
  const catalog = useAgentStackCatalog();

  return (
    <div className="pv-stack">
      <p className="pv-settings-note">
        Most people never need this page. Change these only if replies feel slow or words are misheard.
      </p>
      {catalog.data ? (
        <Models stack={profile.agentStack} catalog={catalog.data} />
      ) : catalog.isError ? (
        <ErrorState
          title="Couldn’t load the models"
          reason="The list of models did not arrive. Your current setup is unchanged."
          onRetry={() => void catalog.refetch()}
          retrying={catalog.isFetching}
        />
      ) : (
        <div className="pv-stack" aria-busy="true" aria-label="Loading models">
          <Skeleton height={220} />
          <Skeleton height={120} />
        </div>
      )}
    </div>
  );
}

function Models({ stack, catalog }: { stack: AgentStackDto; catalog: AgentStackCatalogDto }) {
  const { save, saveWithUndo } = useDashboard();
  const change = useVoiceChange();
  const [switching, setSwitching] = useState(false);
  const preset = findPreset(catalog, stack.preset);
  const custom = stack.preset === null;
  const { primary, listen } = stack.language;

  // The switch button goes away with the ready-made view, so focus moves on to the first choice.
  const choices = useRef<HTMLDivElement>(null);
  const takeFocus = useRef(false);
  useEffect(() => {
    if (!custom || !takeFocus.current) return;
    takeFocus.current = false;
    choices.current?.querySelector<HTMLInputElement>('input:checked, input')?.focus();
  }, [custom]);

  const chooseOwn = async () => {
    setSwitching(true);
    takeFocus.current = true;
    if (!(await change('You now have your own setup', { preset: null }))) takeFocus.current = false;
    setSwitching(false);
  };

  // A retired model cannot be saved back, so replacing one offers no Undo.
  const choose = (kind: 'llm' | 'stt', id: string) => {
    const before = stack[kind].model;
    const chosen = catalog[kind].find((m) => m.id === id);
    const edits = { agentStack: { [kind]: { model: id } } };
    if (!chosen || !catalog[kind].some((m) => m.id === before)) return save(edits);
    saveWithUndo(
      `${kind === 'llm' ? 'Thinking' : 'Listening'} now uses ${chosen.label}`,
      edits,
      { agentStack: { [kind]: { model: before } } },
    );
  };

  const llm = catalog.llm.find((m) => m.id === stack.llm.model);
  const stt = catalog.stt.find((m) => m.id === stack.stt.model);
  const usable = sttFor(catalog, primary, listen);
  // What is saved is always shown, even if the language settings have since ruled it out.
  const offered = catalog.stt.filter((m) => usable.includes(m) || m === stt);
  const hidden = catalog.stt.filter((m) => !offered.includes(m));
  const language = languageLabel(catalog, primary);

  const retired = (kind: 'thinking' | 'listening', saved: string, fallback: string | undefined) => (
    <Notice>
      The {kind} model you had (<span className="pv-models-id">{saved}</span>) is no longer offered.
      {' '}Calls use {fallback ?? 'the standard model'} instead{custom ? ' until you choose one' : ''}.
    </Notice>
  );
  const retiredLlm = llm ? null : retired('thinking', stack.llm.model, catalog.llm.find((m) => m.id === catalog.defaults.llm.model)?.label);
  const retiredStt = stt ? null : retired('listening', stack.stt.model, catalog.stt.find((m) => m.id === catalog.defaults.stt.model)?.label);

  return (
    <>
      <div ref={choices}>
        <SettingsGroup
          title={custom ? 'Models' : 'Models in use'}
          description={custom
            ? 'Changes apply from the next conversation.'
            : `These come with your ready-made voice${preset ? `, ${preset.label}` : ''}.`}
        >
          <SettingRow label="Thinking" description="Writes what the agent says.">
            {retiredLlm}
            {custom ? (
              <ModelChoice label="Thinking model" options={catalog.llm} value={stack.llm.model} onChange={(id) => choose('llm', id)} />
            ) : llm ? <InUse name={llm.label} detail={llm.description} /> : null}
          </SettingRow>
          <SettingRow
            label="Listening"
            description={custom
              ? `Turns speech into text. You see the models that work with ${language}${listen === ListenMode.Multilingual ? ' and follow a visitor who switches language' : ''}.`
              : 'Turns what the visitor says into text.'}
          >
            {retiredStt}
            {custom ? (
              <>
                <ModelChoice
                  label="Listening model"
                  options={offered}
                  value={stack.stt.model}
                  onChange={(id) => choose('stt', id)}
                  facts={(model) => sttFacts(catalog, model)}
                />
                {stt && !usable.includes(stt) ? (
                  <Notice tone="error">{stt.label} does not fit your language settings. Choose another model.</Notice>
                ) : null}
                {hidden.length > 0 ? (
                  <div className="pv-field-hint">
                    <p>Not offered:</p>
                    <ul className="pv-models-hidden">
                      {hidden.map((model) => (
                        <li key={model.id}>
                          {model.label}: {sttHears(model, primary) ? 'follows one language at a time' : `does not understand ${language}`}.
                        </li>
                      ))}
                    </ul>
                    <ButtonLink size="sm" variant="tertiary" to={VOICE_PAGE}>Change language settings</ButtonLink>
                  </div>
                ) : null}
              </>
            ) : stt ? <InUse name={stt.label} detail={stt.description} /> : null}
          </SettingRow>
          {custom ? (
            <SettingRow label="Ready-made voice" description="Choosing one again replaces these models.">
              <div><ButtonLink to={VOICE_PAGE}>Go to Voice and language</ButtonLink></div>
            </SettingRow>
          ) : (
            <SettingRow
              label="Choose your own"
              description="This switches to your own setup. The voice and models stay as they are until you change one."
            >
              <div className="pv-models-actions">
                <Button loading={switching} onClick={() => void chooseOwn()}>Choose models myself</Button>
                <ButtonLink variant="tertiary" to={VOICE_PAGE}>Change ready-made voice</ButtonLink>
              </div>
            </SettingRow>
          )}
        </SettingsGroup>
      </div>
      <RecognisedWords terms={stack.stt.keyterms} model={stt} editable={custom} />
    </>
  );
}

function sttFacts(catalog: AgentStackCatalogDto, model: CatalogSttModel): string {
  const { languages } = model;
  return [
    languages === null ? 'Any language' : languages.length === 1 ? `${languageLabel(catalog, languages[0])} only` : `${languages.length} languages`,
    model.multilingual ? 'follows language switching' : 'one language at a time',
    model.keyterms ? 'uses your word list' : 'no word list',
  ].join(' · ');
}

function InUse({ name, detail }: { name: string; detail: string }) {
  return (
    <div>
      <p className="pv-setting-label">{name}</p>
      <p className="pv-settings-note">{detail}</p>
    </div>
  );
}

function ModelChoice<M extends { id: string; label: string; description: string }>({ label, options, value, onChange, facts }: {
  label: string;
  options: M[];
  value: string;
  onChange: (id: string) => void;
  facts?: (model: M) => string;
}) {
  return (
    <div className="pv-options" role="radiogroup" aria-label={label}>
      {options.map((model) => (
        <label key={model.id} className="pv-option" data-selected={model.id === value}>
          <input type="radio" name={label} checked={model.id === value} onChange={() => onChange(model.id)} />
          <span className="pv-option-copy">
            <span className="pv-setting-label">{model.label}</span>
            <span className="pv-settings-note">{model.description}</span>
            {facts ? <span className="pv-field-hint">{facts(model)}</span> : null}
          </span>
        </label>
      ))}
    </div>
  );
}
