import type { PublicProfileDto } from '@typings/profileApi';

const MAX_PROMPTS = 3;

/**
 * Three things a visitor could ask, drawn from what the owner actually saved,
 * so a first-time visitor facing a microphone button has somewhere to start.
 * Each names something real on this page — a work, a skill, a way to reach
 * them — so the agent can always answer it from the profile.
 */
export function askPrompts(profile: PublicProfileDto): string[] {
  const prompts: string[] = [];
  const [firstWork, secondWork] = profile.works;
  const [firstCapability] = profile.capabilities;

  if (firstWork) prompts.push(`Tell me about ${firstWork.name}.`);
  if (firstCapability) prompts.push(`What should I know about ${firstCapability.name}?`);
  if (secondWork) prompts.push(`What is ${secondWork.name}?`);
  if (profile.social.calendarUrl || profile.social.links.length > 0) prompts.push('How can I get in touch?');
  if (prompts.length === 0) prompts.push(`What does ${profile.identity.name || 'this profile'} do?`);

  return prompts.slice(0, MAX_PROMPTS);
}
