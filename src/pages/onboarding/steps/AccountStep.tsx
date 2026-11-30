import { useState, useEffect } from 'react';
import type { ProfileVisibility } from '@typings/profileApi';
import { sanitiseUsernameInput } from '@typings/profileApi';
import { useUsernameAvailability, type UsernameStatus } from '@api-hooks/profile/useProfileHooks';
import { Icon, InputField, Notice } from '@shared-components/ui';
import { VISIBILITY_OPTIONS } from '@app/lib/profile/options';
import { StepActions } from '../components/StepActions';
import { StepHeader } from '../components/StepHeader';

interface AccountStepProps {
  username: string;
  visibility: ProfileVisibility;
  protectedPassword: string;
  /** Set when create failed on a username collision after this step passed. */
  externalError: string | null;
  onClearExternalError: () => void;
  onContinue: (v: { username: string; visibility: ProfileVisibility; protectedPassword: string }) => void;
  busy: boolean;
}

const VISIBILITY_HELP: Record<ProfileVisibility, string> = {
  public: 'Anyone with the link can talk to your agent',
  protected: 'Visitors enter a password first',
  private: 'Only you can open it while you prepare',
};

const MIN_PASSWORD = 6;

export function AccountStep({
  username: initialUsername,
  visibility: initialVisibility,
  protectedPassword: initialPassword,
  externalError,
  onClearExternalError,
  onContinue,
  busy,
}: AccountStepProps) {
  const [username, setUsername] = useState(initialUsername);
  const [visibility, setVisibility] = useState<ProfileVisibility>(initialVisibility);
  const [password, setPassword] = useState(initialPassword);
  const [touched, setTouched] = useState(false);

  const status = useUsernameAvailability(username);

  useEffect(() => {
    if (externalError) setTouched(true);
  }, [externalError]);

  const isProtected = visibility === 'protected';
  const passwordValid = !isProtected || password.length >= MIN_PASSWORD;

  // "unknown" means the check itself failed. Blocking would strand the user on a
  // backend hiccup; the server re-checks at create and we recover from the 409.
  const usernameOk = status.state === 'available' || status.state === 'unknown';
  const canContinue = usernameOk && passwordValid && !busy;

  const fieldState = !touched || status.state === 'idle' || status.state === 'checking' || status.state === 'unknown'
    ? 'default'
    : status.state === 'available' ? 'success' : 'error';

  return (
    <form
      className="pv-step-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!canContinue) return;
        onContinue({ username, visibility, protectedPassword: password });
      }}
    >
      <StepHeader
        title="Choose your agent’s link"
        subtitle="Visitors open this address to talk with a voice representative that answers as you, using only the context you provide."
      />

      <div className="pv-field-chrome">
        <label className="pv-label" htmlFor="pv-username">Agent address</label>
        <div className="pv-field-group" data-state={fieldState}>
          <span className="pv-field-prefix" aria-hidden="true">portvilla.in/</span>
          <input
            id="pv-username"
            type="text"
            required
            maxLength={30}
            value={username}
            onChange={(e) => {
              setTouched(true);
              if (externalError) onClearExternalError();
              setUsername(sanitiseUsernameInput(e.target.value));
            }}
            onBlur={() => setTouched(true)}
            placeholder="your-name"
            autoComplete="off"
            spellCheck={false}
            autoFocus
            aria-describedby="pv-username-status"
          />
          <StatusMark status={status} touched={touched} />
        </div>

        <div id="pv-username-status" aria-live="polite">
          {externalError ? (
            <Notice tone="error">{externalError}</Notice>
          ) : touched && (status.state === 'invalid' || status.state === 'unavailable') ? (
            <Notice tone="error">{status.message}</Notice>
          ) : status.state === 'available' ? (
            <Notice tone="success">portvilla.in/{username} is yours</Notice>
          ) : status.state === 'unknown' ? (
            <Notice>Couldn’t check availability right now — you can continue, and we’ll confirm when we save.</Notice>
          ) : (
            <p className="pv-field-hint">Lowercase letters, numbers and hyphens. 3–30 characters.</p>
          )}
        </div>
      </div>

      <div className="pv-field-chrome">
        <span className="pv-label" id="pv-visibility-label">Who can talk to your agent?</span>
        <div className="pv-options" role="radiogroup" aria-labelledby="pv-visibility-label">
          {VISIBILITY_OPTIONS.map((option) => (
            <label key={option.value} className="pv-option" data-selected={visibility === option.value ? 'true' : 'false'}>
              <input
                type="radio"
                name="visibility"
                value={option.value}
                checked={visibility === option.value}
                onChange={() => setVisibility(option.value)}
              />
              <span className="pv-option-copy">
                <span className="pv-h3">{option.label}</span>
                <span className="pv-small">{VISIBILITY_HELP[option.value]}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      {isProtected ? (
        <InputField
          id="pv-access-password"
          label="Access password"
          type="password"
          required
          minLength={MIN_PASSWORD}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={`At least ${MIN_PASSWORD} characters`}
          autoComplete="new-password"
          hint="Share this with anyone you want to let in."
          error={password.length > 0 && password.length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters.` : null}
        />
      ) : null}

      <StepActions
        continueLabel="Set agent address"
        disabled={!canContinue}
        busy={busy}
        disabledHint={
          !usernameOk
            ? 'Pick an available address to continue.'
            : !passwordValid
              ? `Your access password needs at least ${MIN_PASSWORD} characters.`
              : undefined
        }
      />
    </form>
  );
}

/** The verdict beside the address: a word and an icon, never a colour alone. */
function StatusMark({ status, touched }: { status: UsernameStatus; touched: boolean }) {
  if (!touched || status.state === 'idle' || status.state === 'unknown') return null;
  if (status.state === 'checking') return <Icon name="refresh" size="sm" className="pv-btn-spin" />;
  if (status.state === 'available') return <span className="pv-eyebrow" data-tone="accent" aria-hidden="true">yes</span>;
  return <span className="pv-eyebrow" aria-hidden="true">no</span>;
}
