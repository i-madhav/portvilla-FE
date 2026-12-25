import type { VoiceTrouble } from '../hooks/useHeldVoice';

/* Everything the orb says that is not the owner's own words. */

/** The two ways to go round. */
export const GUIDE_ME = 'Guide me';
export const EXPLORE = 'I’ll explore';

export function greeting(agentName: string, owner: string, tagline: string | null, { led, canTalk }: { led: boolean; canTalk: boolean }): string[] {
  return [
    `Hello. I’m ${agentName}, an AI. I speak for ${owner}.`,
    ...(tagline ? [tagline] : []),
    led ? 'Let me show you round.' : canTalk ? 'Pick anything above. Or hold me, and ask.' : 'Pick anything above.',
  ];
}

/** As much of a growing answer as can be read at a glance: the sentence being said, and the one before if both are short. */
export function nowSaying(text: string): string {
  const sentences = text.trim().match(/[^.!?…]+(?:[.!?…]+["”’)]*(?=\s|$)|[.!?…]+(?=\S)|$)/g)?.map((part) => part.trim()).filter(Boolean) ?? [];
  const last = sentences.at(-1) ?? '';
  const before = sentences.at(-2);
  return before && before.length + last.length < AT_A_GLANCE ? `${before} ${last}` : last;
}
const AT_A_GLANCE = 110;

export const WAKING = 'One moment.';
export const LISTENING = 'I’m listening.';
export const THE_END = 'That’s everything I have. Stay as long as you like.';
export const GOODBYE = 'Good to meet you.';

export function troubleLine(trouble: VoiceTrouble, owner: string): string {
  switch (trouble) {
    case 'hold-again': return 'Good. Now hold me, and ask.';
    case 'let-go': return 'Hold me a little longer. I need a moment to wake.';
    case 'mic-blocked': return 'I can’t hear you. Your browser is keeping the microphone from me.';
    case 'resting': return 'I’ve done my talking for this month. I can still show you round.';
    case 'busy': return 'I’m with someone else just now. Try me again in a few minutes.';
    case 'closed-today': return 'I’m resting my voice until tomorrow. I can still show you round.';
    case 'enough-today': return `We’ve talked a lot today. ${owner} would love to hear from you directly.`;
    case 'failed': return 'I couldn’t wake up just now. Hold me again.';
  }
}

export const LOCKED = 'I can’t talk on a locked page. I can still show you round.';
