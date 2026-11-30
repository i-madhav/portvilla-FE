import { useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ROUTES } from '@routes/index';
import { Avatar, Brand, Button, ButtonAnchor, ButtonLink, Chip, Icon, InputField, Notice, Panel, Skeleton } from '@shared-components/ui';
import type { PublicProfileDto } from '@typings/profileApi';
import { mediaUrl } from '@app/lib/media/mediaUrl';
import './public-profile.css';
import { usePublicProfile } from './hooks/usePublicProfile';
import { usePortfolioVoice } from './hooks/usePortfolioVoice';
import { askPrompts } from './lib/askPrompts';
import { VoiceStage } from './VoiceStage';

export function PublicProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { state, unlock } = usePublicProfile(username);

  if (state.status === 'loading') {
    return (
      <ProfileFrame busy>
        <div className="pv-profile-info">
          <Panel className="pv-profile-head">
            <div className="pv-profile-id">
              <Skeleton width={64} height={64} shape="tile" />
              <div className="pv-profile-name">
                <Skeleton width="48%" height={24} shape="pill" />
                <Skeleton width="70%" height={14} shape="pill" />
              </div>
            </div>
            <Skeleton height={14} shape="pill" />
            <Skeleton width="82%" height={14} shape="pill" />
          </Panel>
        </div>
        <div className="pv-profile-stage">
          <Panel className="pv-voice-idle" padded={false}>
            <Skeleton width={80} height={80} shape="pill" />
            <Skeleton width="48%" height={24} shape="pill" />
            <Skeleton width={180} height={48} shape="pill" />
          </Panel>
        </div>
      </ProfileFrame>
    );
  }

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

  return <ProfileView profile={state.profile} username={username} />;
}

/**
 * The page's top bar and ground. Every state of the public page sits in it,
 * so the brand and the way out are where the visitor left them.
 */
function ProfileFrame({ children, busy = false }: { children: ReactNode; busy?: boolean }) {
  return (
    <div className="pv-profile" aria-busy={busy || undefined} aria-label={busy ? 'Loading profile' : undefined}>
      <header className="pv-profile-top">
        <Brand />
        <Link className="pv-link pv-small" to={ROUTES.SIGNUP}>Create your own agent</Link>
      </header>
      <div className="pv-profile-layout">{children}</div>
    </div>
  );
}

/** A dead end with a way out: what happened, and one thing to do next. */
function StatusPage({ title, body, action }: { title: string; body: string; action: ReactNode }) {
  return (
    <div className="pv-centered">
      <div className="pv-centered-brand"><Brand /></div>
      <div className="pv-centered-copy">
        <h1 className="pv-h2">{title}</h1>
        <p className="pv-body">{body}</p>
        <div className="pv-centered-actions">{action}</div>
      </div>
    </div>
  );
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

/**
 * The visitor's page. At ≥1024px it is two panes that fill the screen: what
 * the owner saved, to read, and the agent's stage, held in view so a slide
 * the agent shows is never scrolled away. Below that, one column with the
 * agent docked at the bottom.
 */
function ProfileView({ profile, username }: { profile: PublicProfileDto; username?: string }) {
  const id = profile.identity;
  const ownerName = id.name || profile.username;
  const voice = usePortfolioVoice(username ?? profile.username);
  const prompts = useMemo(() => askPrompts(profile), [profile]);

  return (
    <ProfileFrame>
      <div className="pv-profile-info">
        {/* The cover is user content, so its image is the one dynamic style here. */}
        {id.coverImage ? <div className="pv-profile-cover" style={{ backgroundImage: `url(${mediaUrl(id.coverImage, 'l')})` }} aria-hidden="true" /> : null}

        <Panel as="section" className="pv-profile-head" aria-label="About">
          <div className="pv-profile-id">
            <Avatar name={ownerName} src={id.primaryImage} seed={profile.username} />
            <div className="pv-profile-name">
              <h1 className="pv-h2">{id.name}</h1>
              {id.tagline ? <p className="pv-body">{id.tagline}</p> : null}
              <div className="pv-chips">
                {id.location ? <Chip icon="globe">{id.location}</Chip> : null}
                {id.industry ? <Chip icon="layers">{id.industry}</Chip> : null}
                {id.availability ? <Chip icon="spark" tone="accent">{id.availability}</Chip> : null}
              </div>
            </div>
          </div>
          {id.bio ? <p className="pv-body">{id.bio}</p> : null}
        </Panel>

        {id.about ? (
          <Card title="About"><p className="pv-body pv-prewrap">{id.about}</p></Card>
        ) : null}

        {profile.capabilities.length > 0 ? (
          <Card title="Skills">
            <div className="pv-chips">
              {profile.capabilities.map((capability, index) => (
                <Chip key={`${capability.name}-${index}`} tone="accent">{capability.name}</Chip>
              ))}
            </div>
          </Card>
        ) : null}

        {profile.timeline.length > 0 ? (
          <Card title="Journey">
            <div className="pv-stack-tight">
              {profile.timeline.map((entry, index) => (
                <div key={`${entry.label}-${index}`} className="pv-tl-row" data-highlight={entry.highlight ? 'true' : 'false'}>
                  <span className="pv-small pv-mono pv-tabular">
                    {entry.date}{entry.endDate ? ` – ${entry.endDate}` : entry.date ? ' – now' : ''}
                  </span>
                  <div className="pv-tl-copy">
                    <span className="pv-h3">
                      {entry.label}
                      {entry.organization ? <span className="pv-small"> · {entry.organization}</span> : null}
                    </span>
                    {entry.description ? <p className="pv-small">{entry.description}</p> : null}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ) : null}

        {profile.works.length > 0 ? (
          <Card title="Work">
            <ul className="pv-entries">
              {profile.works.map((work, index) => (
                <li key={`${work.name}-${index}`} className="pv-entry">
                  <div className="pv-entry-title">
                    <span className="pv-h3">{work.name}</span>
                    {work.url ? (
                      <a className="pv-row-open pv-focusable" href={work.url} target="_blank" rel="noopener noreferrer">Visit<Icon name="external" size="sm" /></a>
                    ) : null}
                  </div>
                  {work.tagline ? <p className="pv-small">{work.tagline}</p> : null}
                  {work.description ? <p className="pv-body">{work.description}</p> : null}
                  {work.technologies.length > 0 ? (
                    <div className="pv-chips">
                      {work.technologies.map((technology, tIndex) => <Chip key={`${technology}-${tIndex}`}>{technology}</Chip>)}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        {profile.social.links.length > 0 || profile.social.calendarUrl ? (
          <Card title="Get in touch">
            <div className="pv-work-links">
              {profile.social.calendarUrl ? (
                <ButtonAnchor variant="primary" icon="calendar" href={profile.social.calendarUrl} target="_blank" rel="noopener noreferrer">Book a call</ButtonAnchor>
              ) : null}
              {profile.social.links.map((link, index) => (
                <ButtonAnchor key={`${link.platform}-${index}`} iconEnd="external" href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.label || link.platform}
                </ButtonAnchor>
              ))}
            </div>
          </Card>
        ) : null}

        <Notice>Powered by Portvilla — a voice agent that answers only from what {ownerName} has saved.</Notice>
      </div>

      <section className="pv-profile-stage" aria-label={`Talk to ${profile.agentName}`}>
        <VoiceStage voice={voice} agentName={profile.agentName} ownerName={ownerName} prompts={prompts} />
      </section>
    </ProfileFrame>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Panel as="section" className="pv-profile-card" aria-label={title}>
      <p className="pv-eyebrow">{title}</p>
      {children}
    </Panel>
  );
}
