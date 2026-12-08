import { FONT } from '../lib/scene/constants';

interface TalkPromptProps {
  visible   : boolean;
  micBlocked: boolean;
  onTalk    : () => void;
}

/**
 * The landing page asks before it listens (decision 0009 in the agent repo).
 *
 * The intro agent joins and introduces itself when the orb arrives, but the
 * microphone stays off until the visitor taps here. The line under the button
 * says what the voice is and what happens to theirs, before the mic is on.
 */
export default function TalkPrompt({ visible, micBlocked, onTalk }: TalkPromptProps) {
  return (
    <div
      style={{
        position      : 'fixed',
        left          : 0,
        right         : 0,
        bottom        : 'clamp(28px, 7vh, 64px)',
        zIndex        : 20,
        display       : 'flex',
        flexDirection : 'column',
        alignItems    : 'center',
        gap           : 10,
        padding       : '0 24px',
        textAlign     : 'center',
        opacity       : visible ? 1 : 0,
        transform     : visible ? 'translateY(0)' : 'translateY(12px)',
        /* `visibility` takes it out of the tab order and the accessibility tree once faded out. */
        visibility    : visible ? 'visible' : 'hidden',
        transition    : [
          'opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
          'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
          `visibility 0s linear ${visible ? '0s' : '0.5s'}`,
        ].join(', '),
        pointerEvents : 'none',
      }}
    >
      <button
        type="button"
        onClick={onTalk}
        style={{
          pointerEvents : 'auto',
          padding       : '10px 22px',
          borderRadius  : 999,
          border        : '1px solid rgba(255,255,255,0.16)',
          background    : 'rgba(10, 14, 20, 0.72)',
          backdropFilter: 'blur(16px) saturate(1.4)',
          WebkitBackdropFilter: 'blur(16px) saturate(1.4)',
          color         : 'rgba(255,255,255,0.92)',
          fontFamily    : FONT,
          fontSize      : '0.8rem',
          fontWeight    : 700,
          letterSpacing : '0.16em',
          textTransform : 'uppercase',
          cursor        : 'pointer',
        }}
      >
        Tap to talk
      </button>
      <p
        role={micBlocked ? 'alert' : undefined}
        style={{
          margin    : 0,
          maxWidth  : 420,
          color     : 'rgba(255,255,255,0.72)',
          textShadow: '0 1px 8px rgba(0,0,0,0.9)',
          fontFamily: FONT,
          fontSize  : '0.7rem',
          lineHeight: 1.5,
        }}
      >
        {micBlocked
          ? 'Your browser blocked the microphone. Allow it for this site, then tap again.'
          : 'You’re talking to an AI assistant. Your mic turns on only when you tap. What you say is turned into text by our speech providers so it can answer; we don’t keep a recording or a transcript.'}
      </p>
    </div>
  );
}
