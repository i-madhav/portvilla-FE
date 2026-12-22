import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ROUTES } from '@routes/index';
import { Brand, Button, ButtonLink, Icon, InputField, Panel, StatusPage } from '@shared-components/ui';
import './visit.css';
import { VisitStage } from './components/VisitStage';
import { usePublicProfile } from './hooks/usePublicProfile';

export function PublicProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { state, unlock } = usePublicProfile(username);

  // The night the valley comes up out of, so nothing flashes on the way in.
  if (state.status === 'loading') return <div className="pv-visit" aria-busy="true" aria-label="Loading" />;

  if (state.status === 'not-found') {
    return (
      <StatusPage
        title="Nothing here"
        body="This profile doesn’t exist, or its owner keeps it private. Check the link with whoever shared it."
        action={<ButtonLink variant="primary" to={ROUTES.SIGNUP}>Create your own agent</ButtonLink>}
      />
    );
  }

  if (state.status === 'error') {
    return (
      <StatusPage
        title="Something went wrong"
        body="We couldn’t load this profile. Check your connection and try again."
        action={<Button variant="primary" icon="refresh" onClick={() => window.location.reload()}>Try again</Button>}
      />
    );
  }

  if (state.status === 'protected') {
    return <PasswordGate username={username ?? ''} state={state} onUnlock={unlock} />;
  }

  return <VisitStage profile={state.profile} />;
}

function PasswordGate({ username, state, onUnlock }: {
  username: string;
  state: { status: 'protected'; unlocking: boolean; error: string | null };
  onUnlock: (password: string) => void;
}) {
  const [password, setPassword] = useState('');
  return (
    <div className="pv-centered">
      <div className="pv-centered-brand"><Brand /></div>
      <Panel
        as="form"
        className="pv-gate"
        onSubmit={(event) => {
          event.preventDefault();
          if (password) onUnlock(password);
        }}
      >
        <span className="pv-state-icon" data-tone="accent" aria-hidden="true"><Icon name="lock" size="lg" /></span>
        <div className="pv-section-head-copy">
          <h1 className="pv-h2">This profile is private</h1>
          <p className="pv-body">Enter the password <span className="pv-mono pv-strong">{username}</span> shared with you.</p>
        </div>
        <InputField
          label="Password"
          type="password"
          autoFocus
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Password"
          error={state.error}
        />
        <Button type="submit" variant="primary" size="lg" fullWidth loading={state.unlocking} disabled={!password}>View profile</Button>
      </Panel>
    </div>
  );
}
