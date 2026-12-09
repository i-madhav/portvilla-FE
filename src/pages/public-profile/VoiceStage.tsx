import { useEffect, useRef } from 'react';
import { Button, Panel } from '@shared-components/ui';
import { SlideStage } from './slides/SlideStage';
import type { AgentActivity, PortfolioVoice } from './hooks/usePortfolioVoice';

interface VoiceStageProps {
  voice: PortfolioVoice;
  agentName: string;
  ownerName: string;
  /** Things a visitor could ask, from `askPrompts`. */
  prompts: string[];
}

/**
 * The conversation surface: a presence indicator and whatever the agent has put
 * on screen.
 *
 * Deliberately **not** the landing page's `AgentOrb` — that is a WebGL orb
 * sized for the landing's scroll intro and hero. A portfolio is a document, so
 * its agent gets a document-sized presence. `ORB_TO_PIP` / `ORB_FULLSCREEN` map
 * onto the two layouts below, which is the entire layout state machine.
 *
 * At ≥1024px this fills the public page's stage column, so the idle state is
 * an invitation with room to explain itself; below that it is a compact dock
 * and the explanation and prompts step aside for the button (CSS).
 */
export function VoiceStage({ voice, agentName, ownerName, prompts }: VoiceStageProps) {
  const { status, micBlocked, activity, layout, slide, focusKey, start, stop } = voice;

  if (status === 'resting') {
    return (
      <Panel className="pv-voice-idle" padded={false}>
        <p className="pv-h3">{agentName} is resting this month</p>
        <p className="pv-small">
          This agent has used its conversation time for now. Everything {ownerName} has saved is on this page.
        </p>
      </Panel>
    );
  }

  if (status === 'idle' || status === 'error' || status === 'busy') {
    return (
      <Panel className="pv-voice-idle" padded={false}>
        <div className="pv-voice-intro">
          <span className="pv-presence" data-size="lg" data-activity="waiting" aria-hidden="true" />
          <h2 className="pv-h2">Ask {agentName} about {ownerName}</h2>
          <p className="pv-body">
            {agentName} is an AI assistant, not {ownerName}. It answers out loud from what {ownerName} has saved, and
            puts the matching slide here while it speaks.
          </p>
        </div>
        <Button variant="primary" size="lg" icon="mic" onClick={start}>Talk to {agentName}</Button>
        <p className="pv-small" role={status === 'idle' ? undefined : 'alert'}>
          {status === 'error'
            ? 'Couldn’t start the conversation. Try again in a moment.'
            : status === 'busy'
              ? `${agentName} is busy right now. Try again in a few minutes.`
              : 'Your microphone turns on when you press Talk'}
        </p>
        {/* Decision 0009 (agent repo): say what happens to the visitor's voice before the mic is on. */}
        <p className="pv-small">
          What you say is turned into text by our speech providers so {agentName} can answer. We don’t keep a
          recording or a transcript.
        </p>
        {prompts.length > 0 ? (
          <div className="pv-voice-prompts">
            <p className="pv-eyebrow">Try asking</p>
            <ul>
              {prompts.map((prompt) => <li key={prompt} className="pv-body">“{prompt}”</li>)}
            </ul>
          </div>
        ) : null}
      </Panel>
    );
  }

  const pip = layout === 'pip';

  return (
    <div className="pv-voice-live" data-layout={pip ? 'pip' : 'centre'}>
      {/* Not keyed by slide id: the stage's transition host owns that key, so
          the outgoing slide can animate out instead of vanishing on remount. */}
      {slide ? <SlideStage slide={slide} focusKey={focusKey} /> : null}

      <Panel className="pv-voice-bar" padded={false} data-layout={pip ? 'pip' : 'centre'}>
        <PresenceIndicator activity={activity} amplitudeRef={voice.amplitudeRef} size={pip ? 'sm' : 'lg'} />
        <div className="pv-voice-bar-copy">
          <span className={micBlocked ? 'pv-h3' : 'pv-small'} aria-live="polite">
            {micBlocked
              ? 'Microphone blocked — they can’t hear you'
              : status === 'connecting'
                ? 'Connecting…'
                : ACTIVITY_LABEL[activity](agentName)}
          </span>
          <Button icon="close" onClick={stop}>End</Button>
        </div>
      </Panel>
    </div>
  );
}

const ACTIVITY_LABEL: Record<AgentActivity, (name: string) => string> = {
  waiting: (name) => `${name} is joining…`,
  listening: () => 'Listening',
  speaking: (name) => `${name} is speaking`,
};

/** A disc that breathes with the agent's voice; amplitude goes straight to a CSS variable. */
function PresenceIndicator({ activity, amplitudeRef, size }: {
  activity: AgentActivity;
  amplitudeRef: React.MutableRefObject<number>;
  size: 'sm' | 'lg';
}) {
  const discRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const el = discRef.current;
      if (el) el.style.setProperty('--pv-amp', String(1 + amplitudeRef.current * 0.35));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [amplitudeRef]);

  return (
    <div
      ref={discRef}
      className="pv-presence"
      data-size={size}
      data-activity={activity}
      role="img"
      aria-label={activity === 'speaking' ? 'Agent speaking' : 'Agent listening'}
    />
  );
}
