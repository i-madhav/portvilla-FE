import { KEEP_TALKS_DAYS } from '@typings/conversationApi';
import type { VoiceTrouble } from '../hooks/useVisitorCall';

/* Everything the orb says that is not the owner's own words. */

/** The two ways to go round. */
export const GUIDE_ME = 'Guide me';
export const EXPLORE = 'I’ll explore';

export function greeting(agentName: string, owner: string, tagline: string | null, { led, canTalk }: { led: boolean; canTalk: boolean }): string[] {
  return [
    `Hello. I’m ${agentName}, an AI. I speak for ${owner}.`,
    ...(tagline ? [tagline] : []),
    led ? 'Let me show you round.' : canTalk ? 'Pick anything above. Or touch me, and we can talk.' : 'Pick anything above.',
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

/** Said before the microphone can ever be on (agent decisions 0009 and 0016). */
export function finePrint(agentName: string, owner: string, { canTalk, kept }: { canTalk: boolean; kept: boolean }): string {
  if (!canTalk) return `${agentName} is an AI.`;
  const listens = `${agentName} is an AI. In a call it listens until you mute it or end the call`;
  return kept ? `${listens}. What is said is saved as text for ${owner}, for ${KEEP_TALKS_DAYS} days.` : `${listens}, and nothing you say is kept.`;
}

export const GET_IN_TOUCH = 'Get in touch';

export const WAKING = 'One moment.';
export const LISTENING = 'I’m listening.';
export const THE_END = 'That’s everything I have. Stay as long as you like, or touch me to start again.';
export const GOODBYE = 'Good to meet you. Touch me to start again.';

export function troubleLine(trouble: VoiceTrouble, owner: string): string {
  switch (trouble) {
    case 'mic-blocked': return 'I can’t hear you. Your browser is keeping the microphone from me.';
    case 'resting': return 'I’ve done my talking for this month. I can still show you round.';
    case 'busy': return 'I’m with someone else just now. Try me again in a few minutes.';
    case 'closed-today': return 'I’m resting my voice until tomorrow. I can still show you round.';
    case 'enough-today': return `We’ve talked a lot today. ${owner} would love to hear from you directly.`;
    case 'failed': return 'I couldn’t wake up just now. Try me again.';
  }
}

export const LOCKED = 'I can’t talk on a locked page. I can still show you round.';
/** Said to the owner, looking at their own page. */
export const PREVIEWING = 'I don’t take calls in the preview. Open your page to talk to me.';
