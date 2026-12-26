import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@routes/index';
import { useAppSelector } from '@stores/store';
import { useClipboard } from '@app/hooks/useClipboard';
import { publicProfileUrl } from '@app/lib/api';
import { useProfileCompleteness } from '@pages/dashboard/hooks/useProfileCompleteness';
import type { ProfileDataResponseDto, ProfileVisibility } from '@typings/profileApi';
import { Button, ButtonAnchor, Icon, Panel, SplitShell, Tag } from '@shared-components/ui';
import type { StepProps } from '../components/StepForm';

const NEXT_STEPS_SHOWN = 3;
// A photo does not ground answers, so completeness leaves it out; visitors still see it.
const PHOTO_WEIGHT = 76;

const OUTCOME: Record<ProfileVisibility, { title: (agent: string) => string; body: (name: string) => string }> = {
  public: {
    title: (agent) => `${agent} is live`,
    body: (name) => `It now answers for ${name}. Anyone with the link can talk to it.`,
  },
  protected: {
    title: () => 'Your page is ready, behind a password',
    body: () => 'Visitors need the link and the password you set, so send them both. Voice calls start once you make the page public.',
  },
  private: {
    title: (agent) => `${agent} is set up, but private`,
    body: () => 'Nobody can open your page yet. Make it public when you want your agent to start answering.',
  },
};

const TAG: Record<ProfileVisibility, string> = { public: 'Live', protected: 'Password on', private: 'Private' };

/** The end of setup: what is live, how to reach it, and what is still worth adding. */
export function DoneStep({ flow }: StepProps) {
  const profile = useAppSelector((state) => state.profile.data);
  const { knowsLittle } = useProfileCompleteness(profile);
  const heading = useRef<HTMLHeadingElement>(null);
  const { copied, copy } = useClipboard();

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

  const visibility = profile?.visibility ?? flow.data.visibility;
  const isPrivate = visibility === 'private';
  const url = publicProfileUrl(profile?.username ?? flow.data.username);
  const accessPath = `${ROUTES.AGENT}/access`;
  const agent = profile?.agentPersona.agentName.trim() || 'Your agent';
  const name = profile?.identity.name?.trim() || 'you';

  const copyButton = (
    <Button size="lg" icon={copied ? 'check' : 'copy'} onClick={() => void copy(url, 'Your browser blocked copying. Copy the link from here:')}>
      {copied ? 'Link copied' : 'Copy link'}
    </Button>
  );

  return (
    <SplitShell label="Agent setup" aside={<DoneAside flow={flow} />}>
      <Panel as="section" className="pv-onboarding-card" aria-labelledby="pv-done-title">
        <header className="pv-step-head pv-done-head">
          <Tag tone={visibility === 'public' ? 'live' : 'neutral'}>{TAG[visibility]}</Tag>
          <h1 id="pv-done-title" ref={heading} tabIndex={-1} className="pv-display pv-focusable">
            {OUTCOME[visibility].title(agent)}
          </h1>
          <p className="pv-body">
            {OUTCOME[visibility].body(name)}
            {knowsLittle && !isPrivate ? ' It knows very little so far, so add a few answers before you share the link.' : null}
          </p>
        </header>

        <div className="pv-done-link">
          <p className="pv-small">{isPrivate ? 'Your link, once visitors are allowed' : 'Your link'}</p>
          <p className="pv-done-url pv-mono">{url}</p>
          <div className="pv-done-actions">
            {isPrivate ? (
              <Button variant="primary" size="lg" icon="lock" onClick={() => flow.leave(accessPath)}>Change who can see it</Button>
            ) : (
              <ButtonAnchor variant="primary" size="lg" iconEnd="external" href={url} target="_blank" rel="noopener noreferrer">
                {visibility === 'public' ? 'Open and talk to it' : 'Open your page'}<span className="pv-sr"> (opens in a new tab)</span>
              </ButtonAnchor>
            )}
            {copyButton}
          </div>
          <span className="pv-sr" role="status">{copied ? 'Link copied' : ''}</span>
          {isPrivate ? null : <Link className="pv-link pv-small pv-focusable pv-done-access" to={accessPath} replace>Change who can see it</Link>}
        </div>

        {profile ? <NextSteps profile={profile} /> : null}

        <div className="pv-step-actions">
          <Button size="lg" iconEnd="arrow-right" onClick={() => flow.leave()}>Go to dashboard</Button>
        </div>
      </Panel>
    </SplitShell>
  );
}

/** Every step ticked, so this reads as the last page of the same flow. */
function DoneAside({ flow }: StepProps) {
  return (
    <>
      <div className="pv-split-copy">
        <p className="pv-eyebrow">Agent setup</p>
        <p className="pv-h2">Setup is done.</p>
        <p className="pv-body">You can change anything from the dashboard, and your agent answers from what is saved there.</p>
      </div>
      <ol className="pv-steps" aria-label="Setup steps, finished">
        {flow.steps.map((step) => (
          <li key={step.key}>
            <span className="pv-steps-item" data-state="done">
              <span className="pv-steps-mark" aria-hidden="true"><Icon name="check" size="sm" /></span>
              <span className="pv-steps-label">{step.label}</span>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

function NextSteps({ profile }: { profile: ProfileDataResponseDto }) {
  const { items } = useProfileCompleteness(profile);
  const { entityType, primaryImage } = profile.identity;
  const missing = [
    ...items.filter((item) => !item.done && item.id !== 'name'),
    ...(primaryImage ? [] : [{ id: 'photo', label: entityType === 'individual' ? 'Add a photo' : 'Add a logo', target: 'identity', weight: PHOTO_WEIGHT }]),
  ].sort((a, b) => b.weight - a.weight).slice(0, NEXT_STEPS_SHOWN);

  if (missing.length === 0) return null;

  return (
    <div className="pv-done-next">
      <h2 className="pv-h3">Worth adding next</h2>
      <ul>
        {missing.map((item) => (
          <li key={item.id}>
            <Link className="pv-done-step pv-focusable" to={`${ROUTES.KNOWLEDGE}/${item.target}`} replace>
              <span>{item.label}</span>
              <Icon name="chevron-right" size="sm" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
