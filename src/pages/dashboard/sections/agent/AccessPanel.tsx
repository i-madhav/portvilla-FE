import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { ProfileVisibility } from '@typings/profileApi';
import { Button, ButtonAnchor, Icon, InputField, Notice, Panel, SettingsGroup } from '@shared-components/ui';
import { useClipboard } from '@app/hooks/useClipboard';
import { publicProfileLabel, publicProfileUrl } from '@app/lib/api';
import { VISIBILITY_OPTIONS } from '@app/lib/profile/options';
import { useToast } from '@app/providers/toast';
import { VisitorPreview } from '../../components/VisitorPreview';
import { useDirtyReporter } from '../../hooks/useDirtyReporter';
import { useDashboard } from '../../lib/context';

const MIN_PASSWORD = 6;

const STAYS: Record<ProfileVisibility, string> = {
  public: 'public',
  protected: 'protected by the current password',
  private: 'private',
};

interface Fact { yes: boolean; text: string }

/** What each choice gives a visitor. The API gives a protected page no voice agent. */
const WHO: Record<ProfileVisibility, { who: string; gets: Fact[] }> = {
  public: { who: 'Anyone with the link', gets: [{ yes: true, text: 'Sees your page' }, { yes: true, text: 'Talks to your agent' }] },
  protected: { who: 'Anyone you give the password', gets: [{ yes: true, text: 'Sees your page' }, { yes: false, text: 'No voice calls' }] },
  private: { who: 'Nobody, not even you', gets: [{ yes: false, text: 'Gets “not found”' }, { yes: false, text: 'No voice calls' }] },
};

/** The owner's address, who gets through it, and what that looks like. */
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
    <div className="pv-access">
      <div className="pv-stack">
        <Panel as="section" className="pv-access-link" aria-labelledby="pv-access-link-title">
          <div>
            <h2 className="pv-settings-title" id="pv-access-link-title">Your link</h2>
            <p className="pv-access-address" data-off={saved === 'private'}>{publicProfileLabel(profile.username)}</p>
            <p className="pv-settings-note">
              {saved === 'private' ? 'Nobody can open it while your page is private. ' : 'Put it in your bio, email or proposals. '}It can’t be renamed.
            </p>
          </div>
          <div className="pv-form-actions" data-align="start">
            <Button variant="primary" icon={copied ? 'check' : 'copy'} onClick={() => void copy(url, 'Copying failed. Copy your link from here:')}>
              {copied ? 'Copied' : 'Copy link'}
            </Button>
            <ButtonAnchor iconEnd="external" href={url} target="_blank" rel="noopener noreferrer">Open</ButtonAnchor>
            <span className="pv-sr" role="status">{copied ? 'Link copied' : ''}</span>
          </div>
        </Panel>

        <SettingsGroup
          title="Who can open it"
          description={saved === 'protected' ? 'Switching to another option removes your password.' : 'Changes apply at once.'}
        >
          <div className="pv-access-body">
            <div className="pv-options" data-layout="cards" role="radiogroup" aria-label="Who can open it" onKeyDown={trackArrows} onKeyUp={trackArrows}>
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
                    <span className="pv-settings-note">{WHO[value].who}</span>
                    {WHO[value].gets.map(({ yes, text }) => (
                      <span key={text} className="pv-access-fact" data-yes={yes}><Icon name={yes ? 'check' : 'close'} size="sm" />{text}</span>
                    ))}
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
          </div>
        </SettingsGroup>
      </div>
      <VisitorPreview />
    </div>
  );
}
