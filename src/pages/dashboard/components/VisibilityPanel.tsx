import { useState } from 'react';
import type { ProfileVisibility, UpdateProfilePayload } from '@typings/profileApi';
import { Button, Icon, InputField, Panel, Segmented, type IconName } from '@shared-components/ui';
import { VISIBILITY_COPY, VISIBILITY_OPTIONS } from '@app/lib/profile/options';
import { useSectionForm } from '../hooks/useSectionForm';

const ICON: Record<ProfileVisibility, IconName> = { public: 'eye', protected: 'lock', private: 'eye-off' };
const MIN_PASSWORD = 6;

interface VisibilityPanelProps {
  visibility: ProfileVisibility;
  save: (payload: UpdateProfilePayload) => Promise<void>;
}

/**
 * Who can reach the agent. Choosing an option shows what it means; the save
 * button appears only once something would change, and a password-protected
 * choice asks for the password before it can be saved.
 */
export function VisibilityPanel({ visibility, save }: VisibilityPanelProps) {
  const [draft, setDraft] = useState<ProfileVisibility>(visibility);
  const [password, setPassword] = useState('');
  const reset = () => {
    setDraft(visibility);
    setPassword('');
  };
  const form = useSectionForm(save, () => setPassword(''));

  const needsPassword = draft === 'protected';
  const passwordShort = needsPassword && password.length > 0 && password.length < MIN_PASSWORD;
  const dirty = draft !== visibility || (needsPassword && password.length > 0);
  const valid = !needsPassword || password.length >= MIN_PASSWORD;

  return (
    <Panel>
      <form
        className="pv-visibility"
        onSubmit={form.submit(() => valid ? ({
          visibility: { visibility: draft, ...(needsPassword ? { protectedPassword: password } : {}) },
        }) : null)}
      >
        <span className="pv-state-icon" data-size="sm" data-tone={draft === 'private' ? undefined : 'accent'} aria-hidden="true">
          <Icon name={ICON[draft]} />
        </span>
        <div className="pv-visibility-copy">
          <Segmented label="Profile visibility" options={VISIBILITY_OPTIONS} value={draft} onChange={setDraft} />
          <p className="pv-body">{VISIBILITY_COPY[draft]}</p>

          {needsPassword ? (
            <InputField
              label={visibility === 'protected' ? 'New visitor password' : 'Visitor password'}
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              placeholder={`At least ${MIN_PASSWORD} characters`}
              hint={visibility === 'protected' && !password ? 'Leave blank to keep the current password.' : 'Share it with the people you want to let in.'}
              error={passwordShort ? `Use at least ${MIN_PASSWORD} characters.` : null}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          ) : null}

          {dirty ? (
            <div className="pv-form-actions" data-align="start">
              <Button type="submit" variant="primary" icon="check" loading={form.saving} disabled={!valid}>Save access</Button>
              <Button variant="tertiary" onClick={reset} disabled={form.saving}>Cancel</Button>
            </div>
          ) : null}
        </div>
      </form>
    </Panel>
  );
}
