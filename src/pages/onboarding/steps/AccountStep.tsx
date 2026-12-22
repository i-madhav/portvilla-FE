import { useEffect, useState } from 'react';
import { useUsernameAvailability, type UsernameStatus } from '@api-hooks/profile/useProfileHooks';
import { publicProfileLabel } from '@app/lib/api';
import { VISIBILITY_COPY, VISIBILITY_OPTIONS } from '@app/lib/profile/options';
import { Field, Icon, InputField } from '@shared-components/ui';
import { useAppSelector } from '@stores/store';
import { sanitiseUsernameInput, validateUsername } from '@typings/profileApi';
import { StepActions } from '../components/StepActions';
import { StepForm, type StepProps } from '../components/StepForm';
import { StepHeader } from '../components/StepHeader';
import { MIN_ACCESS_PASSWORD } from '../lib/stepRules';

const ADDRESS_ID = 'pv-username';
const PASSWORD_ID = 'pv-access-password';
const PERMANENT_ID = 'pv-username-permanent';

const focusField = (id: string) => document.getElementById(id)?.focus();

/** The agent's address, then who may open it. */
export function AccountStep({ flow }: StepProps) {
  const { data, patch, profileCreated, usernameError } = flow;
  const { username, visibility, protectedPassword } = data;
  const savedVisibility = useAppSelector((state) => state.profile.data?.visibility);
  // A created profile holds its own address: checking it would call it taken.
  const status = useUsernameAvailability(profileCreated ? '' : username);
  const local = validateUsername(username);

  /** The owner has left the field or pressed Continue, so a bad name is an error. */
  const [judged, setJudged] = useState(false);
  /** Continue was pressed before the server had answered. */
  const [waiting, setWaiting] = useState(false);

  const isProtected = visibility === 'protected';
  // Left empty, the password of an already protected profile stays as it is.
  const keepsPassword = profileCreated && savedVisibility === 'protected' && !protectedPassword;
  const needsPassword = isProtected && !keepsPassword && protectedPassword.length < MIN_ACCESS_PASSWORD;

  const proceed = () => {
    setJudged(true);
    if (!profileCreated) {
      if (!local.valid) {
        focusField(ADDRESS_ID);
        void flow.next();
        return;
      }
      if (status.state === 'checking') {
        setWaiting(true);
        return;
      }
      if (usernameError || status.state === 'unavailable') {
        focusField(ADDRESS_ID);
        return;
      }
    }
    if (needsPassword) focusField(PASSWORD_ID);
    void flow.next();
  };

  useEffect(() => {
    if (!waiting || status.state === 'checking') return;
    setWaiting(false);
    proceed();
    // Only the server's answer resumes a waiting Continue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, status.state]);

  const passwordProblem = needsPassword && flow.problem
    ? `Use a password of at least ${MIN_ACCESS_PASSWORD} characters.`
    : null;

  return (
    <StepForm flow={flow} onSubmit={proceed}>
      <StepHeader
        title={profileCreated ? 'Your agent’s link' : 'Choose your agent’s link'}
        subtitle="Visitors open this address to talk with your agent."
      />

      {profileCreated ? (
        <Field id={ADDRESS_ID} label="Agent address" hint="The address is set and can’t be changed.">
          {({ id, describedBy }) => (
            <div className="pv-field-group pv-account-fixed">
              <span className="pv-field-prefix" aria-hidden="true">{publicProfileLabel('')}</span>
              <input id={id} value={username} readOnly aria-describedby={describedBy} />
            </div>
          )}
        </Field>
      ) : (
        <div className="pv-field-chrome">
          <AddressField
            value={username}
            status={status}
            judged={judged}
            waiting={waiting}
            serverError={usernameError}
            invalidReason={local.valid ? null : username ? local.reason ?? '' : 'Choose an address for your agent.'}
            onChange={(next) => {
              setWaiting(false);
              patch({ username: next });
            }}
            onBlur={() => { if (username) setJudged(true); }}
          />
          <p className="pv-field-hint" id={PERMANENT_ID}>You can’t change the address once your agent is created.</p>
        </div>
      )}

      <div className="pv-field-chrome">
        <span className="pv-label" id="pv-visibility-label">Who can talk to your agent?</span>
        <div className="pv-options" role="radiogroup" aria-labelledby="pv-visibility-label">
          {VISIBILITY_OPTIONS.map((option) => (
            <label key={option.value} className="pv-option" data-selected={visibility === option.value}>
              <input
                type="radio"
                name="visibility"
                value={option.value}
                checked={visibility === option.value}
                onChange={() => patch({ visibility: option.value })}
              />
              <span className="pv-option-copy">
                <span className="pv-h3">{option.label}</span>
                <span className="pv-small">{VISIBILITY_COPY[option.value]}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      {isProtected ? (
        <InputField
          id={PASSWORD_ID}
          label="Access password"
          type="password"
          value={protectedPassword}
          onChange={(event) => patch({ protectedPassword: event.target.value })}
          autoComplete="new-password"
          hint={profileCreated && savedVisibility === 'protected'
            ? 'Leave empty to keep your current password.'
            : `At least ${MIN_ACCESS_PASSWORD} characters. Share it with the people you want to let in.`}
          error={passwordProblem}
        />
      ) : null}

      <StepActions flow={flow} waiting={waiting} />
    </StepForm>
  );
}

interface AddressFieldProps {
  value: string;
  status: UsernameStatus;
  judged: boolean;
  waiting: boolean;
  serverError: string | null;
  invalidReason: string | null;
  onChange: (next: string) => void;
  onBlur: () => void;
}

/** The address as it will read, with the server's verdict in words under it. */
function AddressField({ value, status, judged, waiting, serverError, invalidReason, onChange, onBlur }: AddressFieldProps) {
  const link = publicProfileLabel(value);
  const error = serverError
    ?? (judged && invalidReason)
    ?? (status.state === 'unavailable' ? `${link} is taken or reserved. Try another.` : null);

  let message = 'Lowercase letters, numbers and hyphens, 3 to 30 characters.';
  if (status.state === 'invalid') message = status.message;
  if (status.state === 'checking') message = waiting ? `Checking ${link}. We’ll continue when we know.` : `Checking ${link}…`;
  if (status.state === 'available') message = `${link} is available.`;
  if (status.state === 'unknown') message = 'We couldn’t check if it’s free. You can continue; we’ll confirm it when your agent is created.';
  const available = !error && status.state === 'available';

  return (
    <Field
      id={ADDRESS_ID}
      label="Agent address"
      error={error || null}
      hint={(
        <span className="pv-account-status">
          {available ? <Icon name="check" size="sm" /> : null}
          <span>{message}</span>
        </span>
      )}
    >
      {({ id, describedBy, invalid }) => (
        <>
          <div className="pv-field-group" data-state={error ? 'error' : available ? 'success' : undefined}>
            <span className="pv-field-prefix" aria-hidden="true">{publicProfileLabel('')}</span>
            <input
              id={id}
              type="text"
              maxLength={30}
              value={value}
              onChange={(event) => onChange(sanitiseUsernameInput(event.target.value))}
              onBlur={onBlur}
              placeholder="your-name"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus={!value}
              aria-invalid={invalid}
              aria-describedby={`${describedBy} ${PERMANENT_ID}`}
            />
          </div>
          {/* A region that stays mounted, so each new verdict is announced. */}
          <span className="pv-sr" role="status">{error ? '' : message}</span>
        </>
      )}
    </Field>
  );
}
