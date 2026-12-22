import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { ProfileVisibility } from '@typings/profileApi';
import { Button, ButtonAnchor, InputField, Notice, SettingRow, SettingsGroup } from '@shared-components/ui';
import { useClipboard } from '@app/hooks/useClipboard';
import { publicProfileUrl } from '@app/lib/api';
import { VISIBILITY_COPY, VISIBILITY_OPTIONS } from '@app/lib/profile/options';
import { useToast } from '@app/providers/toast';
import { useDirtyReporter } from '../../hooks/useDirtyReporter';
import { useDashboard } from '../../lib/context';

const MIN_PASSWORD = 6;

const STAYS: Record<ProfileVisibility, string> = {
  public: 'public',
  protected: 'protected by the current password',
  private: 'private',
};

/** The owner's address, and who gets through it. */
export function AccessPanel() {
  const { profile, save, saveWithUndo, commit } = useDashboard();
  const { showToast } = useToast();
  const saved = profile.visibility;
  const url = publicProfileUrl(profile.username);
  const { copied, copy } = useClipboard();

  /** A radio the owner is on that is not in effect yet. */
  const [choice, setChoice] = useState<ProfileVisibility | null>(null);
  const [changing, setChanging] = useState(false);
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sending, setSending] = useState(false);
  const arrowing = useRef(false);
  const radios = useRef<Partial<Record<ProfileVisibility, HTMLInputElement | null>>>({});

  const pending = choice === saved ? null : choice;
  const selected = pending ?? saved;
  const formOpen = pending === 'protected' || (changing && selected === 'protected');
  const tooShort = password.length < MIN_PASSWORD;

  useDirtyReporter('Access and link: visitor password not set', formOpen && password !== '');

  const reset = () => {
    setChoice(null);
    setChanging(false);
    setPassword('');
    setTried(false);
    setFailed(false);
  };

  const apply = (next: 'public' | 'private') => {
    setChoice(null);
    setChanging(false);
    setFailed(false);
    if (next === saved) return;
    const title = next === 'public' ? 'Public: anyone with the link can open it' : 'Your page is now private';
    if (saved !== 'protected') {
      saveWithUndo(title, { visibility: { visibility: next } }, { visibility: { visibility: saved } });
      return;
    }
    // Leaving `protected` deletes the password on the server, so there is nothing to undo to.
    save({ visibility: { visibility: next } });
    showToast({ type: 'info', title, message: 'The old password was removed.' });
  };

  // Arrow keys select radios as they move, so they only preview; nothing is published.
  const choose = (next: ProfileVisibility) => {
    if (arrowing.current || next === 'protected') {
      setChoice(next);
      setChanging((open) => open && next === saved);
      setFailed(false);
    } else apply(next);
  };

  const trackArrows = (event: KeyboardEvent) => {
    arrowing.current = event.type === 'keydown' && event.key.startsWith('Arrow');
  };

  const cancel = () => {
    reset();
    radios.current[saved]?.focus();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    setFailed(false);
    if (tooShort) return;
    setSending(true);
    const ok = await commit({ visibility: { visibility: 'protected', protectedPassword: password } });
    setSending(false);
    if (!ok) {
      setFailed(true);
      return;
    }
    radios.current.protected?.focus();
    reset();
    showToast({ type: 'success', title: saved === 'protected' ? 'Password changed' : 'Your page is now protected', message: '' });
  };

  return (
    <SettingsGroup>
      <SettingRow label="Your link" description="This address can’t be renamed.">
        <InputField label="Your link" hideLabel readOnly value={url} onFocus={(event) => event.target.select()} />
        <div className="pv-form-actions" data-align="start">
          <Button icon={copied ? 'check' : 'copy'} onClick={() => void copy(url, 'Copying failed. Copy your link from here:')}>
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <ButtonAnchor icon="external" href={url} target="_blank" rel="noopener noreferrer">Open</ButtonAnchor>
          <span className="pv-sr" role="status">{copied ? 'Link copied' : ''}</span>
        </div>
      </SettingRow>

      <SettingRow
        label="Who can open it"
        description={saved === 'protected' ? 'Switching to another option removes your password.' : 'Changes apply at once.'}
      >
        <div className="pv-options" role="radiogroup" aria-label="Who can open it" onKeyDown={trackArrows} onKeyUp={trackArrows}>
          {VISIBILITY_OPTIONS.map(({ value, label }) => (
            <label key={value} className="pv-option" data-selected={selected === value}>
              <input
                ref={(node) => { radios.current[value] = node; }}
                type="radio"
                name="visibility"
                value={value}
                checked={selected === value}
                onChange={() => choose(value)}
              />
              <span className="pv-option-copy">
                <span className="pv-setting-label">{label}</span>
                <span className="pv-small">{VISIBILITY_COPY[value]}</span>
              </span>
            </label>
          ))}
        </div>

        {pending === 'public' || pending === 'private' ? (
          <>
            <p className="pv-small" role="status">Not changed yet: your page is still {STAYS[saved]}.</p>
            <div className="pv-form-actions" data-align="start">
              <Button variant="primary" onClick={() => { radios.current[pending]?.focus(); apply(pending); }}>
                Make it {pending}
              </Button>
              <Button variant="tertiary" onClick={cancel}>Cancel</Button>
            </div>
          </>
        ) : null}

        {formOpen ? (
          <form className="pv-stack-tight" noValidate onSubmit={(event) => void submit(event)}>
            <InputField
              label={saved === 'protected' ? 'New visitor password' : 'Visitor password'}
              type="password"
              autoComplete="new-password"
              autoFocus={changing}
              minLength={MIN_PASSWORD}
              hint={saved === 'protected'
                ? `At least ${MIN_PASSWORD} characters. The current one stays until you save.`
                : `At least ${MIN_PASSWORD} characters. Your page stays ${saved} until you set it.`}
              error={tried && tooShort ? `Use at least ${MIN_PASSWORD} characters.` : null}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {failed ? (
              <Notice tone="error">
                {saved === 'protected' ? 'Not changed. Your current password still works.' : `Not changed. Your page is still ${saved}.`}
              </Notice>
            ) : null}
            <div className="pv-form-actions" data-align="start">
              <Button type="submit" variant="primary" loading={sending}>
                {saved === 'protected' ? 'Save new password' : 'Set password and protect'}
              </Button>
              <Button variant="tertiary" onClick={cancel} disabled={sending}>Cancel</Button>
            </div>
          </form>
        ) : saved === 'protected' && !pending ? (
          <>
            <p className="pv-small">Your current password can’t be shown. It stays unless you change it.</p>
            <div className="pv-form-actions" data-align="start">
              <Button onClick={() => setChanging(true)}>Change password</Button>
            </div>
          </>
        ) : null}
      </SettingRow>
    </SettingsGroup>
  );
}
