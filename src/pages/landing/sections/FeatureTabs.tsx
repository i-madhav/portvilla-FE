import { useState, type ReactNode } from 'react';
import { Chip, Icon, Tabs } from '@app/shared-components/ui';
import { AgentOrb } from '../components/AgentOrb';
import { ValleyScene } from '../components/ValleyScene';
import { useOrbMode } from '../hooks/useOrbMode';
import { BETA, CARDS, FEATURES, SECTIONS, type FeatureCard } from '../lib/copy';

type FeatureKey = (typeof FEATURES)[number]['key'];

const OPTIONS = FEATURES.map(({ key, label }) => ({ value: key, label }));

/* The card's orb, at the light of the lit valley. */
const ORB_SIZE = 246;

/**
 * What it does: four tabs (a real tablist, no auto-advance), each with its
 * points and a sample card over the lit valley. The orb follows the tab.
 */
export function FeatureTabs() {
  const [key, setKey] = useState<FeatureKey>(FEATURES[0].key);
  const feature = FEATURES.find((f) => f.key === key) ?? FEATURES[0];
  const orb = useOrbMode(feature.orb);

  return (
    <section id={SECTIONS[0].id} className="pv-stack-card pv-features" data-card aria-labelledby="pv-features-title">
      <div className="pv-stack-inner">
        <h2 id="pv-features-title" className="pv-sr">{SECTIONS[0].label}</h2>
        <Tabs label={SECTIONS[0].label} options={OPTIONS} value={key} onChange={setKey}>
          <div className="pv-features-grid">
            <div className="pv-features-text">
              {feature.beta ? <Chip>{BETA}</Chip> : null}
              <h3 className="pv-landing-title">{feature.title}</h3>
              <p className="pv-landing-lede">{feature.desc}</p>
              <ul className="pv-features-points">
                {feature.points.map((point) => (
                  <li key={point.t}>
                    <span className="pv-features-dot" aria-hidden="true" />
                    <span>
                      <b>{point.t}</b>
                      <span>{point.d}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="pv-features-art">
              <ValleyScene p={0.62} zoom={1.3}>
                <span className="pv-landing-orb pv-features-orb">
                  <AgentOrb size={ORB_SIZE} handle={orb} />
                </span>
              </ValleyScene>
              <div className="pv-features-card">
                <Card card={feature.card} />
              </div>
            </div>
          </div>
        </Tabs>
      </div>
    </section>
  );
}

function CardHead({ children }: { children: ReactNode }) {
  return (
    <div className="pv-card-head">
      {children}
      <span className="pv-card-sample">{CARDS.sample}</span>
    </div>
  );
}

function Card({ card }: { card: FeatureCard }) {
  switch (card) {
    case 'conversation': {
      const c = CARDS.conversation;
      return (
        <>
          <CardHead>
            <Chip tone="live">{c.live}</Chip>
            <span className="pv-card-meta">{c.url}</span>
          </CardHead>
          <p className="pv-card-ask">{c.question}</p>
          <p className="pv-card-answer">{c.answer}</p>
        </>
      );
    }
    case 'project': {
      const c = CARDS.project;
      return (
        <>
          <CardHead>
            <Chip tone="accent">{c.tag}</Chip>
            <span className="pv-card-meta pv-tabular">{c.count}</span>
          </CardHead>
          <b className="pv-card-title">{c.title}</b>
          <p className="pv-card-meta">{c.desc} {c.note}.</p>
          <div className="pv-card-thumbs" aria-hidden="true"><span /><span /><span /></div>
        </>
      );
    }
    case 'draft': {
      const c = CARDS.draft;
      return (
        <>
          <CardHead><b>{c.title}</b></CardHead>
          <ul className="pv-card-rows">
            {c.rows.map((row) => (
              <li key={row.label}>
                <span>{row.label}</span>
                {row.status === 'Ready' ? (
                  <Chip tone="muted" icon="check">{row.status}</Chip>
                ) : row.status === 'Needs a look' ? (
                  <Chip tone="live" icon="alert">{row.status}</Chip>
                ) : (
                  <span className="pv-card-meta">{row.status}</span>
                )}
              </li>
            ))}
          </ul>
        </>
      );
    }
    case 'gaps': {
      const c = CARDS.gaps;
      return (
        <>
          <CardHead><b>{c.title}</b></CardHead>
          <ul className="pv-card-rows">
            {c.rows.map((row) => (
              <li key={row.q}>
                <span>{row.q}</span>
                <span className="pv-card-meta pv-tabular">{row.n}×</span>
                <span className="pv-card-action">
                  <Icon name="plus" size="sm" />
                  {c.action}
                </span>
              </li>
            ))}
          </ul>
        </>
      );
    }
  }
}
